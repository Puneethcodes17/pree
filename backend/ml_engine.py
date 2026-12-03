import os
import math
import joblib
import numpy as np
import pandas as pd
from datetime import datetime, timedelta, timezone
from typing import Dict, Any, List, Tuple, Optional
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split

MODEL_DIR = os.path.join(os.path.dirname(__file__), "data", "models")
os.makedirs(MODEL_DIR, exist_ok=True)

RF_MODEL_PATH = os.path.join(MODEL_DIR, "rf_latency_model.joblib")
BASE_MODEL_PATH = os.path.join(MODEL_DIR, "baseline_latency_model.joblib")
METRICS_PATH = os.path.join(MODEL_DIR, "model_metrics.joblib")

FEATURE_NAMES = [
    "latency_lag_1",
    "latency_lag_2",
    "latency_lag_3",
    "rolling_mean_3",
    "rolling_std_3",
    "latency_delta",
    "jitter_lag_1",
    "packet_loss_lag_1",
    "hour_sin",
    "hour_cos"
]

class LatencyPredictor:
    def __init__(self):
        self.rf_model: Optional[RandomForestRegressor] = None
        self.baseline_model: Optional[Ridge] = None
        self.metrics: Dict[str, Any] = {}
        self.feature_importances: List[Dict[str, Any]] = []
        self.is_trained = False
        self._load_saved_models()

    def _load_saved_models(self):
        if os.path.exists(RF_MODEL_PATH) and os.path.exists(BASE_MODEL_PATH) and os.path.exists(METRICS_PATH):
            try:
                self.rf_model = joblib.load(RF_MODEL_PATH)
                self.baseline_model = joblib.load(BASE_MODEL_PATH)
                saved_metrics = joblib.load(METRICS_PATH)
                self.metrics = saved_metrics.get("metrics", {})
                self.feature_importances = saved_metrics.get("feature_importances", [])
                self.is_trained = True
                print("[LatencyPredictor] Loaded persisted models and evaluation metrics.")
            except Exception as e:
                print(f"[LatencyPredictor] Error loading saved models: {e}")

    def prepare_features(self, df: pd.DataFrame) -> Tuple[pd.DataFrame, pd.Series]:
        """
        Creates time-series lag and rolling features from raw telemetry data.
        """
        df = df.copy()
        if "timestamp" in df.columns:
            df["dt"] = pd.to_datetime(df["timestamp"])
            df = df.sort_values("dt").reset_index(drop=True)
            hours = df["dt"].dt.hour + df["dt"].dt.minute / 60.0
            df["hour_sin"] = np.sin(2 * np.pi * hours / 24.0)
            df["hour_cos"] = np.cos(2 * np.pi * hours / 24.0)
        else:
            df["hour_sin"] = 0.0
            df["hour_cos"] = 1.0

        # Lag features
        df["latency_lag_1"] = df["latency_ms"].shift(1)
        df["latency_lag_2"] = df["latency_ms"].shift(2)
        df["latency_lag_3"] = df["latency_ms"].shift(3)
        
        # Rolling features
        df["rolling_mean_3"] = df["latency_ms"].shift(1).rolling(window=3, min_periods=1).mean()
        df["rolling_std_3"] = df["latency_ms"].shift(1).rolling(window=3, min_periods=1).std().fillna(1.0)
        
        # First difference (rate of change)
        df["latency_delta"] = df["latency_lag_1"] - df["latency_lag_2"]
        
        # Jitter & packet loss lags
        df["jitter_lag_1"] = df["jitter_ms"].shift(1) if "jitter_ms" in df.columns else 2.0
        df["packet_loss_lag_1"] = df["packet_loss_pct"].shift(1) if "packet_loss_pct" in df.columns else 0.0

        # Drop NaN rows resulting from shifts
        clean_df = df.dropna(subset=FEATURE_NAMES + ["latency_ms"]).copy()

        X = clean_df[FEATURE_NAMES]
        y = clean_df["latency_ms"]
        return X, y

    def train(self, data_records: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Trains both Random Forest Regressor and Baseline Ridge Regression model.
        Calculates MAE, RMSE, R² for both models.
        """
        if len(data_records) < 30:
            raise ValueError(f"Need at least 30 records for ML training, received {len(data_records)}.")

        df = pd.DataFrame(data_records)
        X, y = self.prepare_features(df)

        if len(X) < 20:
            raise ValueError("Not enough valid feature rows after lag transformation.")

        # Train/Test Split (80% train, 20% test without shuffling to preserve time continuity)
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, shuffle=False)

        # 1. Random Forest Regressor
        rf = RandomForestRegressor(
            n_estimators=120,
            max_depth=12,
            min_samples_split=4,
            random_state=42,
            n_jobs=-1
        )
        rf.fit(X_train, y_train)
        rf_preds = rf.predict(X_test)

        rf_mae = float(mean_absolute_error(y_test, rf_preds))
        rf_rmse = float(np.sqrt(mean_squared_error(y_test, rf_preds)))
        rf_r2 = float(r2_score(y_test, rf_preds))

        # 2. Baseline Model (Ridge Regression)
        baseline = Ridge(alpha=1.0)
        baseline.fit(X_train, y_train)
        base_preds = baseline.predict(X_test)

        base_mae = float(mean_absolute_error(y_test, base_preds))
        base_rmse = float(np.sqrt(mean_squared_error(y_test, base_preds)))
        base_r2 = float(r2_score(y_test, base_preds))

        # Feature Importances
        importances = []
        for name, imp in zip(FEATURE_NAMES, rf.feature_importances_):
            importances.append({
                "feature": name,
                "importance": round(float(imp) * 100, 2)
            })
        importances.sort(key=lambda x: x["importance"], reverse=True)

        self.rf_model = rf
        self.baseline_model = baseline
        self.feature_importances = importances
        self.is_trained = True

        self.metrics = {
            "training_samples": len(X_train),
            "testing_samples": len(X_test),
            "trained_at": datetime.now(timezone.utc).isoformat(),
            "random_forest": {
                "name": "Random Forest Regressor (120 Trees)",
                "mae": round(rf_mae, 2),
                "rmse": round(rf_rmse, 2),
                "r2_score": round(rf_r2, 4),
            },
            "baseline_model": {
                "name": "Ridge Linear Regression (Baseline)",
                "mae": round(base_mae, 2),
                "rmse": round(base_rmse, 2),
                "r2_score": round(base_r2, 4),
            },
            "r2_improvement_pct": round(((rf_r2 - base_r2) / abs(base_r2 + 1e-6)) * 100, 1) if base_r2 != 0 else 0.0
        }

        # Persist models to disk
        joblib.dump(rf, RF_MODEL_PATH)
        joblib.dump(baseline, BASE_MODEL_PATH)
        joblib.dump({
            "metrics": self.metrics,
            "feature_importances": self.feature_importances
        }, METRICS_PATH)

        return self.metrics

    def predict_horizons(self, recent_records: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Generates predictions for +5 min, +15 min, and +30 min using the trained Random Forest.
        Computes confidence intervals, spike probability, and latency classification.
        """
        if not self.is_trained or self.rf_model is None:
            raise RuntimeError("ML Model has not been trained yet. Please train the model first.")

        if len(recent_records) < 5:
            raise ValueError(f"Need at least 5 recent records to extract lag features, got {len(recent_records)}.")

        df = pd.DataFrame(recent_records)
        df["latency_ms"] = df["latency_ms"].astype(float)
        df["jitter_ms"] = df["jitter_ms"].astype(float) if "jitter_ms" in df.columns else 2.5
        df["packet_loss_pct"] = df["packet_loss_pct"].astype(float) if "packet_loss_pct" in df.columns else 0.0

        latencies = list(df["latency_ms"].values[-5:])
        jitters = list(df["jitter_ms"].values[-5:])
        losses = list(df["packet_loss_pct"].values[-5:])

        now = datetime.now(timezone.utc)
        predictions = []
        
        # Step intervals for +5m, +15m, +30m (assuming 5m step simulation)
        time_offsets = [5, 15, 30]
        cur_latencies = list(latencies)

        for offset in time_offsets:
            future_dt = now + timedelta(minutes=offset)
            hours = future_dt.hour + future_dt.minute / 60.0
            hour_sin = np.sin(2 * np.pi * hours / 24.0)
            hour_cos = np.cos(2 * np.pi * hours / 24.0)

            lag_1 = cur_latencies[-1]
            lag_2 = cur_latencies[-2]
            lag_3 = cur_latencies[-3]
            roll_mean_3 = np.mean(cur_latencies[-3:])
            roll_std_3 = float(np.std(cur_latencies[-3:])) if len(cur_latencies) >= 3 else 1.0
            delta = lag_1 - lag_2
            jit_lag = jitters[-1]
            loss_lag = losses[-1]

            feature_vec = pd.DataFrame([[
                lag_1, lag_2, lag_3, roll_mean_3, roll_std_3,
                delta, jit_lag, loss_lag, hour_sin, hour_cos
            ]], columns=FEATURE_NAMES)

            # Forecast using all estimators to estimate tree variance (confidence bound)
            tree_preds = [tree.predict(feature_vec.values)[0] for tree in self.rf_model.estimators_]
            predicted_val = float(np.mean(tree_preds))
            tree_std = float(np.std(tree_preds))
            
            # Baseline forecast for comparison
            base_pred_val = float(self.baseline_model.predict(feature_vec)[0]) if self.baseline_model else predicted_val

            # Confidence interval: 95% approx ± 1.96 * tree_std
            lower_bound = max(2.0, predicted_val - 1.96 * tree_std)
            upper_bound = predicted_val + 1.96 * tree_std

            # Latency category
            if predicted_val < 40.0:
                classification = "Low"
                status_color = "emerald"
            elif predicted_val < 100.0:
                classification = "Medium"
                status_color = "amber"
            else:
                classification = "High"
                status_color = "rose"

            # Confidence score (0 to 100%): lower uncertainty / std gives higher confidence
            uncertainty_ratio = tree_std / (predicted_val + 1e-4)
            confidence_pct = max(65.0, min(99.0, round((1.0 - uncertainty_ratio) * 100, 1)))

            # Spike detection
            current_latest = latencies[-1]
            is_spike_predicted = (predicted_val - current_latest) > 25.0 or predicted_val > 110.0

            predictions.append({
                "horizon_minutes": offset,
                "target_time": future_dt.isoformat(),
                "predicted_latency_ms": round(predicted_val, 2),
                "baseline_latency_ms": round(base_pred_val, 2),
                "lower_bound_ms": round(lower_bound, 2),
                "upper_bound_ms": round(upper_bound, 2),
                "classification": classification,
                "status_color": status_color,
                "confidence_pct": confidence_pct,
                "spike_detected": is_spike_predicted
            })

            # Append forward prediction for multi-step autoregressive roll
            cur_latencies.append(predicted_val)

        # Overall congestion probability calculation
        max_predicted = max(p["predicted_latency_ms"] for p in predictions)
        if max_predicted < 45.0:
            congestion_risk = round(min(20.0, max_predicted / 2.5), 1)
        elif max_predicted < 90.0:
            congestion_risk = round(20.0 + ((max_predicted - 45.0) / 45.0) * 45.0, 1)
        else:
            congestion_risk = round(min(98.0, 65.0 + ((max_predicted - 90.0) / 60.0) * 33.0), 1)

        result = {
            "timestamp": now.isoformat(),
            "model_used": "Random Forest Regressor (Ensemble)",
            "baseline_model_used": "Ridge Linear Regression",
            "current_latency_ms": round(float(latencies[-1]), 2),
            "predictions": predictions,
            "congestion_risk_pct": congestion_risk,
            "overall_classification": predictions[0]["classification"],
            "sudden_spike_alert": any(p["spike_detected"] for p in predictions),
            "feature_importances": self.feature_importances[:5]
        }
        return result

# Global singleton
ml_engine = LatencyPredictor()
