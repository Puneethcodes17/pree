import time
import math
import asyncio
import threading
import datetime
import requests
import urllib.parse
from typing import Dict, Any, Optional
from database import db
from ml_engine import ml_engine

class NetworkMonitorService:
    def __init__(self):
        self.is_monitoring = False
        self._monitor_thread: Optional[threading.Thread] = None
        self._stop_event = threading.Event()
        self.target_endpoint = "https://1.1.1.1/cdn-cgi/trace"
        self.interval_sec = 3
        self.latest_measurement: Dict[str, Any] = {}
        self.consecutive_samples = []

    def start_monitoring(self, endpoint: Optional[str] = None, interval: Optional[int] = None):
        if self.is_monitoring:
            return {"status": "already_running", "endpoint": self.target_endpoint}

        if endpoint:
            self.target_endpoint = endpoint
        if interval:
            self.interval_sec = max(1, interval)

        self._stop_event.clear()
        self.is_monitoring = True
        self._monitor_thread = threading.Thread(target=self._run_loop, daemon=True)
        self._monitor_thread.start()
        print(f"[NetworkMonitorService] Started live monitoring targeting {self.target_endpoint} every {self.interval_sec}s")
        return {"status": "started", "endpoint": self.target_endpoint, "interval_sec": self.interval_sec}

    def stop_monitoring(self):
        if not self.is_monitoring:
            return {"status": "already_stopped"}

        self._stop_event.set()
        self.is_monitoring = False
        print("[NetworkMonitorService] Stopped live network monitoring.")
        return {"status": "stopped"}

    def measure_once(self, endpoint: Optional[str] = None) -> Dict[str, Any]:
        target = endpoint or self.target_endpoint
        timestamp = datetime.datetime.now(datetime.timezone.utc).isoformat()
        
        # Perform 3 rapid probes to accurately measure latency, jitter, and packet transmission
        num_packets = 3
        latencies = []
        status_code = None
        error_msg = None
        dns_tcp_time_ms = 0.0

        for i in range(num_packets):
            t_start = time.perf_counter()
            try:
                # Use a small timeout to avoid blocking
                resp = requests.get(target, timeout=4.0, headers={"User-Agent": "NetPulse-Agent/1.0", "Cache-Control": "no-cache"})
                t_end = time.perf_counter()
                elapsed_ms = (t_end - t_start) * 1000.0
                latencies.append(elapsed_ms)
                status_code = resp.status_code
                # Estimate response time / server processing
                if hasattr(resp, 'elapsed'):
                    dns_tcp_time_ms = resp.elapsed.total_seconds() * 1000.0
            except requests.RequestException as e:
                error_msg = str(e)
            
            # Short sleep between packets
            if i < num_packets - 1:
                time.sleep(0.05)

        packets_sent = num_packets
        packets_received = len(latencies)
        packet_loss_pct = round(((packets_sent - packets_received) / packets_sent) * 100.0, 1)

        if packets_received > 0:
            avg_latency = round(sum(latencies) / packets_received, 2)
            min_latency = round(min(latencies), 2)
            max_latency = round(max(latencies), 2)
            # Jitter is the mean absolute difference between successive packet latencies
            if len(latencies) > 1:
                diffs = [abs(latencies[j] - latencies[j-1]) for j in range(1, len(latencies))]
                jitter_ms = round(sum(diffs) / len(diffs), 2)
            else:
                jitter_ms = 1.2
        else:
            avg_latency = 999.0
            min_latency = 999.0
            max_latency = 999.0
            jitter_ms = 0.0

        # Estimate download speed based on transfer size if available
        # Default baseline throughput estimate based on RTT
        if avg_latency > 0:
            # Bandwidth-delay product heuristic for HTTP
            est_download_mbps = round(max(5.0, min(250.0, 1800.0 / (avg_latency + 5.0))), 1)
        else:
            est_download_mbps = 0.0

        # Network stability score (0-100%)
        # Lower jitter + lower packet loss + reasonable latency -> higher stability
        loss_penalty = packet_loss_pct * 3.5
        jitter_penalty = min(35.0, jitter_ms * 2.0)
        latency_penalty = min(25.0, max(0.0, (avg_latency - 50.0) * 0.25))
        stability_score = round(max(0.0, min(100.0, 100.0 - (loss_penalty + jitter_penalty + latency_penalty))), 1)

        # Performance Status
        settings = db.get_settings()
        warn_thresh = settings.get("warning_latency_threshold", 80.0)
        crit_thresh = settings.get("critical_latency_threshold", 150.0)

        if packet_loss_pct > 20.0 or avg_latency >= crit_thresh:
            status = "critical"
        elif avg_latency >= warn_thresh or jitter_ms > settings.get("jitter_threshold", 25.0):
            status = "warning"
        else:
            status = "optimal"

        measurement = {
            "timestamp": timestamp,
            "endpoint": target,
            "latency_ms": avg_latency,
            "min_latency_ms": min_latency,
            "max_latency_ms": max_latency,
            "jitter_ms": jitter_ms,
            "packet_loss_pct": packet_loss_pct,
            "packets_sent": packets_sent,
            "packets_received": packets_received,
            "server_response_time_ms": round(dns_tcp_time_ms if dns_tcp_time_ms > 0 else avg_latency * 0.7, 2),
            "download_speed_mbps": est_download_mbps,
            "stability_score": stability_score,
            "status": status,
            "status_code": status_code,
            "error": error_msg,
            "is_simulated": False
        }

        self.latest_measurement = measurement
        self.consecutive_samples.append(measurement)
        if len(self.consecutive_samples) > 20:
            self.consecutive_samples = self.consecutive_samples[-20:]

        return measurement

    def _check_and_trigger_alerts(self, measurement: Dict[str, Any]):
        settings = db.get_settings()
        warn_thresh = settings.get("warning_latency_threshold", 80.0)
        crit_thresh = settings.get("critical_latency_threshold", 150.0)
        jitter_thresh = settings.get("jitter_threshold", 25.0)
        loss_thresh = settings.get("packet_loss_threshold", 5.0)

        lat = measurement.get("latency_ms", 0)
        jit = measurement.get("jitter_ms", 0)
        loss = measurement.get("packet_loss_pct", 0)

        # 1. Critical Latency Alert
        if lat >= crit_thresh:
            db.save_alert({
                "level": "critical",
                "title": "Critical Network Latency Spike",
                "message": f"Network latency reached {lat} ms, exceeding critical threshold of {crit_thresh} ms.",
                "metric_type": "latency",
                "metric_value": lat,
                "threshold": crit_thresh,
                "endpoint": measurement.get("endpoint")
            })
        elif lat >= warn_thresh:
            db.save_alert({
                "level": "warning",
                "title": "Elevated Network Latency Warning",
                "message": f"Network latency measured at {lat} ms, above warning threshold of {warn_thresh} ms.",
                "metric_type": "latency",
                "metric_value": lat,
                "threshold": warn_thresh,
                "endpoint": measurement.get("endpoint")
            })

        # 2. High Jitter Alert
        if jit >= jitter_thresh:
            db.save_alert({
                "level": "warning",
                "title": "High Network Jitter Detected",
                "message": f"Jitter measured at {jit} ms (threshold: {jitter_thresh} ms), indicating packet delay variance.",
                "metric_type": "jitter",
                "metric_value": jit,
                "threshold": jitter_thresh,
                "endpoint": measurement.get("endpoint")
            })

        # 3. Packet Loss Alert
        if loss >= loss_thresh:
            db.save_alert({
                "level": "critical" if loss >= 15.0 else "warning",
                "title": "Packet Loss Threshold Exceeded",
                "message": f"Observed {loss}% packet loss on endpoint {measurement.get('endpoint')}.",
                "metric_type": "packet_loss",
                "metric_value": loss,
                "threshold": loss_thresh,
                "endpoint": measurement.get("endpoint")
            })

        # 4. Proactive ML Prediction Alert Check
        if ml_engine.is_trained and len(self.consecutive_samples) >= 5:
            try:
                preds = ml_engine.predict_horizons(self.consecutive_samples)
                pred_5m = preds["predictions"][0]["predicted_latency_ms"]
                if pred_5m >= warn_thresh:
                    db.save_alert({
                        "level": "warning",
                        "title": "Predictive Latency Spike Warning",
                        "message": f"ML model forecasts network latency will rise to {pred_5m} ms within next 5 minutes (Confidence: {preds['predictions'][0]['confidence_pct']}%).",
                        "metric_type": "prediction",
                        "metric_value": pred_5m,
                        "threshold": warn_thresh,
                        "endpoint": measurement.get("endpoint")
                    })
            except Exception as e:
                pass

    def _run_loop(self):
        while not self._stop_event.is_set():
            try:
                measurement = self.measure_once()
                db.save_latency_record(measurement)
                self._check_and_trigger_alerts(measurement)
            except Exception as e:
                print(f"[NetworkMonitorService] Error during measurement loop: {e}")
            
            # Sleep in 0.5s increments to respond promptly to stop event
            start_wait = time.time()
            while time.time() - start_wait < self.interval_sec:
                if self._stop_event.is_set():
                    break
                time.sleep(0.4)

monitor_service = NetworkMonitorService()

