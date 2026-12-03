import os
import io
import csv
import datetime
from typing import Optional, List, Dict, Any
from fastapi import FastAPI, HTTPException, Query, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field

from database import db
from ml_engine import ml_engine
from monitor_service import monitor_service
from sample_data_generator import generate_sample_latency_data

app = FastAPI(
    title="NetPulse API – Predictive Network Latency Analysis",
    version="1.0.0",
    description="Enterprise Cloud Network Monitoring & ML Latency Prediction Service"
)

# Enable CORS for frontend development and production
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ----------------- Request / Response Models -----------------

class StartMonitoringRequest(BaseModel):
    endpoint: Optional[str] = None
    interval_sec: Optional[int] = Field(default=3, ge=1, le=60)

class ServerCreateRequest(BaseModel):
    name: str
    provider: str
    region: str
    endpoint_url: str
    location: Optional[str] = "Global"

class SettingsUpdateRequest(BaseModel):
    warning_latency_threshold: Optional[float] = None
    critical_latency_threshold: Optional[float] = None
    jitter_threshold: Optional[float] = None
    packet_loss_threshold: Optional[float] = None
    monitoring_interval_sec: Optional[int] = None
    default_endpoint: Optional[str] = None

# ----------------- Lifecycle Event -----------------

@app.on_event("startup")
def startup_event():
    # If database has no latency records, seed initial sample data so ML model and charts work out-of-the-box
    history = db.get_latency_history(limit=5)
    if not history:
        print("[Startup] No latency records found. Seeding initial benchmark dataset...")
        sample_records = generate_sample_latency_data(hours=48, interval_minutes=15)
        db.seed_data(sample_records)
    
    # Check if ML model is trained, if not train it on available history
    if not ml_engine.is_trained:
        print("[Startup] Training initial Random Forest and Baseline ML models...")
        all_records = db.get_latency_history(limit=1000)
        try:
            ml_engine.train(all_records)
            print("[Startup] ML Models successfully trained and ready.")
        except Exception as e:
            print(f"[Startup] Initial ML model training deferred: {e}")

# ----------------- System & Health Routes -----------------

@app.get("/api/status")
def get_system_status():
    db_status = db.get_status()
    return {
        "status": "online",
        "service": "NetPulse Network Latency & ML Engine",
        "database": db_status,
        "monitoring": {
            "is_active": monitor_service.is_monitoring,
            "target_endpoint": monitor_service.target_endpoint,
            "interval_sec": monitor_service.interval_sec
        },
        "machine_learning": {
            "model_trained": ml_engine.is_trained,
            "model_type": "Random Forest Regressor + Baseline Ridge",
            "feature_count": len(ml_engine.feature_importances) if ml_engine.feature_importances else 0
        },
        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat()
    }

# ----------------- Dashboard Route -----------------

@app.get("/api/dashboard")
def get_dashboard_summary():
    # Fetch recent latency measurements
    history = db.get_latency_history(limit=60)
    
    if not history:
        # Fallback if no history yet
        return {
            "current_latency_ms": 0.0,
            "avg_latency_ms": 0.0,
            "min_latency_ms": 0.0,
            "max_latency_ms": 0.0,
            "packet_loss_pct": 0.0,
            "jitter_ms": 0.0,
            "stability_score": 100.0,
            "performance_status": "optimal",
            "monitoring_active": monitor_service.is_monitoring,
            "history": [],
            "predictions": None
        }

    latest = history[-1]
    latencies = [float(r.get("latency_ms", 0)) for r in history]
    jitters = [float(r.get("jitter_ms", 0)) for r in history]
    losses = [float(r.get("packet_loss_pct", 0)) for r in history]

    avg_lat = round(sum(latencies) / len(latencies), 2)
    min_lat = round(min(latencies), 2)
    max_lat = round(max(latencies), 2)
    avg_jit = round(sum(jitters) / len(jitters), 2)
    avg_loss = round(sum(losses) / len(losses), 2)

    # Determine status
    settings = db.get_settings()
    warn_thresh = settings.get("warning_latency_threshold", 80.0)
    crit_thresh = settings.get("critical_latency_threshold", 150.0)

    cur_lat = float(latest.get("latency_ms", avg_lat))
    if cur_lat >= crit_thresh or avg_loss > 15.0:
        perf_status = "critical"
    elif cur_lat >= warn_thresh or avg_jit > settings.get("jitter_threshold", 25.0):
        perf_status = "warning"
    else:
        perf_status = "optimal"

    # Network stability score
    stability = latest.get("stability_score")
    if stability is None:
        loss_pen = avg_loss * 3.5
        jit_pen = min(35.0, avg_jit * 2.0)
        stability = round(max(0.0, min(100.0, 100.0 - (loss_pen + jit_pen))), 1)

    # Predictions for next 5, 15, and 30 minutes
    predictions_data = None
    if ml_engine.is_trained and len(history) >= 5:
        try:
            preds_res = ml_engine.predict_horizons(history)
            predictions_data = preds_res
        except Exception as e:
            print(f"[Dashboard] Prediction calculation note: {e}")

    return {
        "current_latency_ms": cur_lat,
        "avg_latency_ms": avg_lat,
        "min_latency_ms": min_lat,
        "max_latency_ms": max_lat,
        "packet_loss_pct": round(float(latest.get("packet_loss_pct", avg_loss)), 2),
        "jitter_ms": round(float(latest.get("jitter_ms", avg_jit)), 2),
        "download_speed_mbps": float(latest.get("download_speed_mbps", 110.0)),
        "stability_score": stability,
        "performance_status": perf_status,
        "monitoring_active": monitor_service.is_monitoring,
        "target_endpoint": monitor_service.target_endpoint,
        "history": history[-30:],
        "predictions": predictions_data,
        "recent_alerts": db.get_alerts(limit=5)
    }

# ----------------- Live Network Monitoring Routes -----------------

@app.post("/api/monitor/start")
def start_monitoring(req: StartMonitoringRequest):
    res = monitor_service.start_monitoring(endpoint=req.endpoint, interval=req.interval_sec)
    return res

@app.post("/api/monitor/stop")
def stop_monitoring():
    res = monitor_service.stop_monitoring()
    return res

@app.get("/api/monitor/latest")
def get_latest_monitoring_data():
    if not monitor_service.latest_measurement:
        # Take an on-demand measurement
        measurement = monitor_service.measure_once()
        db.save_latency_record(measurement)
        return {
            "measurement": measurement,
            "is_monitoring": monitor_service.is_monitoring,
            "recent_stream": [measurement]
        }

    return {
        "measurement": monitor_service.latest_measurement,
        "is_monitoring": monitor_service.is_monitoring,
        "recent_stream": monitor_service.consecutive_samples
    }

@app.post("/api/monitor/measure")
def trigger_manual_measurement(endpoint: Optional[str] = Query(None)):
    measurement = monitor_service.measure_once(endpoint=endpoint)
    db.save_latency_record(measurement)
    monitor_service._check_and_trigger_alerts(measurement)
    return measurement

# ----------------- Machine Learning Prediction Routes -----------------

@app.get("/api/predict")
def generate_prediction():
    if not ml_engine.is_trained:
        raise HTTPException(
            status_code=400,
            detail="Machine learning model is not yet trained. Click 'Train ML Model' first."
        )

    history = db.get_latency_history(limit=50)
    if len(history) < 5:
        raise HTTPException(
            status_code=400,
            detail="Insufficient latency history to generate prediction (minimum 5 readings required)."
        )

    try:
        preds = ml_engine.predict_horizons(history)
        # Store in prediction history
        db.save_prediction(preds)
        return preds
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")

@app.post("/api/predict/train")
def train_prediction_model():
    history = db.get_latency_history(limit=2000)
    if len(history) < 30:
        # Auto-seed sample benchmark data if history is sparse
        sample_records = generate_sample_latency_data(hours=48, interval_minutes=15)
        db.seed_data(sample_records)
        history = db.get_latency_history(limit=2000)

    try:
        metrics = ml_engine.train(history)
        return {
            "status": "success",
            "message": "Random Forest and Baseline models successfully trained.",
            "metrics": metrics,
            "feature_importances": ml_engine.feature_importances
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Model training failed: {str(e)}")

@app.get("/api/predict/metrics")
def get_model_evaluation_metrics():
    if not ml_engine.is_trained:
        return {
            "is_trained": False,
            "message": "Model not trained yet."
        }
    return {
        "is_trained": True,
        "metrics": ml_engine.metrics,
        "feature_importances": ml_engine.feature_importances
    }

# ----------------- Performance Analytics Routes -----------------

@app.get("/api/analytics")
def get_analytics(hours: int = 24):
    if hasattr(hours, "default"):
        hours = hours.default
    history = db.get_latency_history(limit=1000, hours=hours)
    
    if not history:
        return {
            "records": [],
            "stats": {},
            "hourly_trends": [],
            "stability_score": 100.0,
            "peak_latency": 0.0
        }

    latencies = [float(r.get("latency_ms", 0)) for r in history]
    jitters = [float(r.get("jitter_ms", 0)) for r in history]
    losses = [float(r.get("packet_loss_pct", 0)) for r in history]

    avg_lat = round(sum(latencies) / len(latencies), 2)
    min_lat = round(min(latencies), 2)
    max_lat = round(max(latencies), 2)
    p95_lat = round(float(sorted(latencies)[int(0.95 * len(latencies))]), 2) if len(latencies) > 5 else max_lat
    
    # Hourly trend grouping
    hourly_groups: Dict[int, List[float]] = {}
    for r in history:
        try:
            ts = r.get("timestamp")
            if ts:
                dt = datetime.datetime.fromisoformat(ts.replace("Z", "+00:00"))
                hr = dt.hour
                hourly_groups.setdefault(hr, []).append(float(r.get("latency_ms", 0)))
        except Exception:
            pass

    hourly_trends = []
    for h in sorted(hourly_groups.keys()):
        h_vals = hourly_groups[h]
        hourly_trends.append({
            "hour": f"{h:02d}:00",
            "avg_latency": round(sum(h_vals) / len(h_vals), 2),
            "max_latency": round(max(h_vals), 2),
            "min_latency": round(min(h_vals), 2),
            "samples": len(h_vals)
        })

    # Overall Stability Score calculation
    # Coefficient of variation = std_dev / mean
    if len(latencies) > 1 and avg_lat > 0:
        variance = sum((x - avg_lat) ** 2 for x in latencies) / len(latencies)
        std_dev = variance ** 0.5
        cv = (std_dev / avg_lat)
        # Stability index
        loss_pen = (sum(losses) / len(losses)) * 4.0
        cv_pen = min(40.0, cv * 45.0)
        overall_stability = round(max(10.0, min(100.0, 100.0 - loss_pen - cv_pen)), 1)
    else:
        overall_stability = 95.0

    return {
        "time_range_hours": hours,
        "sample_count": len(history),
        "stats": {
            "avg_latency_ms": avg_lat,
            "min_latency_ms": min_lat,
            "max_latency_ms": max_lat,
            "p95_latency_ms": p95_lat,
            "avg_jitter_ms": round(sum(jitters) / len(jitters), 2),
            "avg_packet_loss_pct": round(sum(losses) / len(losses), 2),
            "overall_stability_score": overall_stability
        },
        "hourly_trends": hourly_trends,
        "records": history[-150:]  # Last 150 points for chart rendering
    }

# ----------------- Cloud Server Monitoring Routes -----------------

@app.get("/api/servers")
def get_cloud_servers():
    return db.get_servers()

@app.post("/api/servers")
def add_cloud_server(server: ServerCreateRequest):
    new_srv = db.add_server(server.dict())
    return new_srv

@app.delete("/api/servers/{server_id}")
def delete_cloud_server(server_id: str):
    success = db.delete_server(server_id)
    if not success:
        raise HTTPException(status_code=404, detail="Server not found")
    return {"status": "deleted", "id": server_id}

@app.post("/api/servers/{server_id}/ping")
def ping_cloud_server(server_id: str):
    servers = db.get_servers()
    target_server = next((s for s in servers if s.get("id") == server_id), None)
    if not target_server:
        raise HTTPException(status_code=404, detail="Server not found")

    url = target_server.get("endpoint_url")
    t0 = datetime.datetime.now()
    try:
        resp = requests.get(url, timeout=5.0, headers={"User-Agent": "NetPulse-CloudCheck/1.0"})
        rtt = (datetime.datetime.now() - t0).total_seconds() * 1000.0
        status = "healthy" if resp.status_code < 400 else "degraded"
        rtt_round = round(rtt, 2)
    except Exception as e:
        status = "critical"
        rtt_round = 999.0

    db.update_server(server_id, {
        "status": status,
        "last_latency_ms": rtt_round,
        "last_checked": datetime.datetime.now(datetime.timezone.utc).isoformat()
    })

    return {
        "id": server_id,
        "status": status,
        "latency_ms": rtt_round,
        "checked_at": datetime.datetime.now(datetime.timezone.utc).isoformat()
    }

# ----------------- Alert & Notification Routes -----------------

@app.get("/api/alerts")
def get_alerts(limit: int = 50, acknowledged: Optional[bool] = None):
    if hasattr(limit, "default"):
        limit = limit.default
    return db.get_alerts(limit=limit, acknowledged=acknowledged)

@app.post("/api/alerts/{alert_id}/ack")
def acknowledge_alert(alert_id: str):
    success = db.acknowledge_alert(alert_id)
    if not success:
        raise HTTPException(status_code=404, detail="Alert not found")
    return {"status": "acknowledged", "id": alert_id}

@app.post("/api/alerts/clear")
def clear_alerts():
    db.clear_alerts()
    return {"status": "cleared"}

@app.post("/api/alerts/test")
def trigger_test_alert():
    alert = db.save_alert({
        "level": "warning",
        "title": "Manual Test Alert",
        "message": "NetPulse threshold verification: Latency reached 94.2 ms on test endpoint.",
        "metric_type": "latency",
        "metric_value": 94.2,
        "threshold": 80.0,
        "endpoint": "https://1.1.1.1/cdn-cgi/trace"
    })
    return alert

# ----------------- Settings Routes -----------------

@app.get("/api/settings")
def get_settings():
    return db.get_settings()

@app.put("/api/settings")
def update_settings(req: SettingsUpdateRequest):
    updates = {k: v for k, v in req.dict().items() if v is not None}
    updated = db.update_settings(updates)
    # Apply to monitor service if changed
    if "monitoring_interval_sec" in updates:
        monitor_service.interval_sec = updates["monitoring_interval_sec"]
    if "default_endpoint" in updates:
        monitor_service.target_endpoint = updates["default_endpoint"]
    return updated

# ----------------- Data Management & Export Routes -----------------

@app.post("/api/data/seed")
def seed_benchmark_data(hours: int = Query(48, ge=6, le=168)):
    sample_records = generate_sample_latency_data(hours=hours, interval_minutes=15)
    db.seed_data(sample_records)
    # Automatically retrain ML model on the seeded dataset
    train_res = ml_engine.train(sample_records)
    return {
        "status": "success",
        "records_seeded": len(sample_records),
        "hours": hours,
        "ml_retrained": True,
        "model_metrics": train_res
    }

@app.get("/api/data/export")
def export_telemetry_data(format: str = Query("json", pattern="^(json|csv)$")):
    records = db.get_latency_history(limit=5000)
    
    if format == "json":
        return JSONResponse(
            content=records,
            headers={"Content-Disposition": "attachment; filename=netpulse_telemetry_export.json"}
        )
    else:
        output = io.StringIO()
        fieldnames = ["timestamp", "endpoint", "latency_ms", "jitter_ms", "packet_loss_pct", "download_speed_mbps", "status", "is_simulated"]
        writer = csv.DictWriter(output, fieldnames=fieldnames, extrasaction='ignore')
        writer.writeheader()
        for r in records:
            writer.writerow(r)
        output.seek(0)
        return StreamingResponse(
            iter([output.getvalue()]),
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=netpulse_telemetry_export.csv"}
        )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
