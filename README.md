# NetPulse – Predictive Network Latency Analysis for Cloud-Based Applications

[![Python](https://img.shields.io/badge/Python-3.13-3776AB?style=flat&logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688?style=flat&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Scikit-Learn](https://img.shields.io/badge/Scikit--Learn-1.4+-F7931E?style=flat&logo=scikitlearn&logoColor=white)](https://scikit-learn.org)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat&logo=react&logoColor=black)](https://react.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4+-06B6D4?style=flat&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![MongoDB](https://img.shields.io/badge/MongoDB-Supported-47A248?style=flat&logo=mongodb&logoColor=white)](https://mongodb.com)

**NetPulse** is a modern, enterprise-grade cloud network monitoring and predictive latency intelligence platform. It couples microsecond active HTTP/TCP round-trip probing with machine learning time-series regression to detect network congestion and predict future latency spikes **5, 15, and 30 minutes in advance**.

Designed with a futuristic dark navy and cyber-cyan glassmorphism interface, NetPulse provides operations teams, DevOps engineers, and cloud architects with actionable, proactive insights before SLA violations occur.

---

## Key Features & Capabilities

### 1. 🔮 Machine Learning Predictive Latency Engine
- **Random Forest Regression Ensemble (120 Trees)** trained on multi-lag historical telemetry.
- **Baseline Model Comparison**: Benchmarks Random Forest against a Ridge Linear Regression baseline.
- **Feature Engineering**:
  - Sequential lags ($t-1, t-2, t-3$)
  - 3-step rolling mean and rolling standard deviation (volatility)
  - First difference / rate of change ($\Delta \text{Latency}$)
  - Jitter and packet loss lags
  - Cyclical diurnal time harmonics ($\sin(\text{hour}), \cos(\text{hour})$).
- **Multi-Horizon Forecasting**: Predicts network latency for $+5\text{ min}$, $+15\text{ min}$, and $+30\text{ min}$.
- **Confidence Intervals & Tree Variance**: 95% confidence bounds computed from the individual estimator spread.
- **Classification & Congestion Probability**: Categorizes delay into **Low (<40ms)**, **Medium (40-100ms)**, and **High (>100ms)** with automated sudden spike anomaly detection.

### 2. ⚡ Live Network Monitoring & Probing
- Real-time active round-trip time (RTT) measurements via HTTP requests to configured endpoints (e.g. Cloudflare Anycast Edge, Google DNS, AWS DynamoDB).
- Packet transmission tracking (e.g., 3/3 sent, 0% drop).
- Instantaneous jitter calculation (successive arrival variance).
- Server response breakdown (DNS lookup + TCP handshake + TTFB).
- Continuous live oscilloscope stream (last 30 probes) and chronological packet log table.
- Clear labeling distinguishing real measured network latency from historical benchmark data.

### 3. 📊 Performance Analytics & Historical Reporting
- Multi-range filtering: 1 Hour, 6 Hours, 24 Hours, and 7 Days.
- Diurnal peak hour latency bottleneck identification (hourly breakdown from 00:00 to 23:00 UTC).
- Jitter volatility and packet drop trendlines.
- Network Stability Score ($0 - 100$) derived from coefficient of variation and loss penalties.
- One-click CSV and JSON telemetry export.

### 4. ☁️ Multi-Cloud Server Monitoring
- Out-of-the-box tracking for major cloud providers: AWS US-East, AWS Europe, GCP US-Central, GCP Asia, Azure East US, and Cloudflare Global Edge.
- On-demand "Ping Endpoint" button for individual servers.
- Modal dialog to register, test, and delete custom cloud endpoints.

### 5. 🚨 Intelligent Alert & Incident Management
- Configurable warning and critical latency thresholds.
- Jitter variance and packet drop anomaly detection.
- **Proactive ML Prediction Alerts**: Warns when future predicted latency is forecast to exceed thresholds.
- Acknowledge and Clear Alert workflows.
- "Simulate Spike / Test Alert" trigger to verify real-time alert mechanics.

### 6. 💾 Resilient Dual Database Engine
- **MongoDB Integration**: Connects seamlessly when `MONGODB_URI` is provided.
- **High-Performance Local Fallback**: Automatically switches to an embedded JSON database if MongoDB is offline, guaranteeing 100% zero-crash out-of-the-box local execution.

---

## System Architecture

```
NetPulse Full-Stack Architecture
│
├── frontend/                     # React 18 + Vite + Tailwind CSS + Recharts
│   ├── src/
│   │   ├── components/           # Navbar, Sidebar, StatCard, NetworkCanvas, Badge
│   │   ├── pages/                # 8 Application Pages
│   │   │   ├── LandingPage.jsx       # Overview & Architecture
│   │   │   ├── DashboardPage.jsx     # Live KPIs & Horizon Glance
│   │   │   ├── LiveMonitoringPage.jsx# Active Probe Oscilloscope
│   │   │   ├── PredictionPage.jsx    # Random Forest ML Forecasting
│   │   │   ├── AnalyticsPage.jsx     # 7-Day Historical Analysis
│   │   │   ├── CloudServersPage.jsx  # Multi-Cloud Endpoints
│   │   │   ├── AlertsPage.jsx        # Warning Triggers & Incident Log
│   │   │   └── SettingsPage.jsx      # Thresholds & Data Management
│   │   ├── services/api.js       # Centralized REST API Client
│   │   └── context/AppContext.jsx# Global State Management
│
└── backend/                      # Python FastAPI + Machine Learning Pipeline
    ├── main.py                   # REST API Routes & CORS
    ├── ml_engine.py              # Random Forest & Baseline Models (Scikit-Learn)
    ├── monitor_service.py        # Active HTTP Probing & Alert Evaluator
    ├── database.py               # MongoDB & Local JSON Dual-Mode Store
    ├── sample_data_generator.py  # 48-Hour Realistic Diurnal Telemetry Seed
    └── data/                     # Serialized Models (.joblib) & Datastores
```

---

## Quick Start Guide

### Prerequisites
- **Python 3.10+** (Python 3.13 tested and supported)
- **Node.js 18+** & npm

### Option A: One-Click Launch (Windows)

Double click the provided launch script:
```bat
start_all.bat
```
This automatically boots the FastAPI backend on port 8000 and the Vite frontend on port 5173.

---

### Option B: Manual Step-by-Step Launch

#### 1. Setup & Launch Backend
Open a terminal in the project root:
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```
The backend initializes the local database, seeds the 48-hour baseline dataset if empty, trains the initial Random Forest models, and exposes interactive OpenAPI documentation at:
👉 **`http://127.0.0.1:8000/docs`**

#### 2. Setup & Launch Frontend
Open a second terminal in the project root:
```bash
cd frontend
npm install
npm run dev
```
Open your browser and navigate to:
👉 **`http://localhost:5173`**

---

## Environment Configuration (`.env`)

You can create a `.env` file in the `backend/` folder based on `.env.example`:

```ini
# MongoDB Connection String (Optional - falls back to local JSON store if offline)
MONGODB_URI=mongodb://localhost:27017
DB_NAME=netpulse_db

# Backend Configuration
HOST=127.0.0.1
PORT=8000

# Default Testing Target
DEFAULT_TARGET_ENDPOINT=https://1.1.1.1/cdn-cgi/trace
DEFAULT_MONITOR_INTERVAL_SEC=3
```

---

## API Reference Overview

| Endpoint | Method | Description |
|---|---|---|
| `/api/status` | `GET` | Health check, DB mode, monitoring status, ML model status |
| `/api/dashboard` | `GET` | Consolidated KPIs, recent 30-point stream, prediction glance |
| `/api/monitor/start` | `POST` | Start continuous background probing |
| `/api/monitor/stop` | `POST` | Stop active probing |
| `/api/monitor/latest` | `GET` | Latest single probe reading and recent stream |
| `/api/monitor/measure` | `POST` | On-demand single HTTP ping |
| `/api/predict` | `GET` | Execute forward +5m, +15m, +30m Random Forest predictions |
| `/api/predict/train` | `POST` | Retrain Random Forest and Ridge baseline models |
| `/api/predict/metrics` | `GET` | Retrieve $R^2$, MAE, RMSE and feature importances |
| `/api/analytics` | `GET` | Historical latency distribution, diurnal breakdown, stability |
| `/api/servers` | `GET`, `POST` | List and add cloud server endpoints |
| `/api/servers/{id}/ping` | `POST` | Immediate latency check for a specific server |
| `/api/alerts` | `GET` | List active alerts and incident history |
| `/api/alerts/{id}/ack` | `POST` | Acknowledge an incident alert |
| `/api/alerts/test` | `POST` | Trigger a manual test alert |
| `/api/settings` | `GET`, `PUT` | Read and update thresholds and sampling rate |
| `/api/data/seed` | `POST` | Seed 48h realistic cloud network telemetry |
| `/api/data/export` | `GET` | Export dataset in CSV or JSON format |

---

## Machine Learning Details

### Model Pipeline
1. **Feature Transformation**: Raw timestamps and latency sequences are lagged ($t-1, t-2, t-3$) and combined with rolling standard deviation $\sigma_3$ and rolling mean $\mu_3$.
2. **Harmonic Encoding**: Time of day is transformed via continuous cyclical projection:
   $$\text{hour\_sin} = \sin\left(\frac{2\pi \cdot \text{hour}}{24}\right), \quad \text{hour\_cos} = \cos\left(\frac{2\pi \cdot \text{hour}}{24}\right)$$
3. **Training & Comparison**:
   - `RandomForestRegressor(n_estimators=120, max_depth=12, random_state=42)`
   - `Ridge(alpha=1.0)` as baseline
4. **Variance Intervals**: Each prediction computes confidence bounds derived from the variance of the 120 decision trees in the ensemble:
   $$\text{Upper} = \hat{y} + 1.96 \cdot \sigma_{\text{trees}}, \quad \text{Lower} = \max(2.0, \, \hat{y} - 1.96 \cdot \sigma_{\text{trees}})$$

---

## License

This project is licensed under the MIT License.
NetPulse – Predictive Network Latency Analysis for Cloud-Based Applications © 2026.

