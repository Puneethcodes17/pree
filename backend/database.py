import os
import json
import uuid
import datetime
from typing import List, Dict, Any, Optional
from dotenv import load_dotenv

load_dotenv()

MONGODB_URI = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
DB_NAME = os.getenv("DB_NAME", "netpulse_db")

DATA_DIR = os.path.join(os.path.dirname(__file__), "data")
os.makedirs(DATA_DIR, exist_ok=True)
LOCAL_STORE_PATH = os.path.join(DATA_DIR, "db_store.json")

# Default Server Endpoints for Cloud Monitoring
DEFAULT_SERVERS = [
    {
        "id": "srv-aws-us-east-1",
        "name": "AWS US East (N. Virginia)",
        "provider": "AWS",
        "region": "us-east-1",
        "endpoint_url": "https://dynamodb.us-east-1.amazonaws.com",
        "status": "healthy",
        "last_latency_ms": 28.4,
        "availability_pct": 99.98,
        "location": "North America (Virginia)"
    },
    {
        "id": "srv-aws-eu-west-1",
        "name": "AWS Europe (Ireland)",
        "provider": "AWS",
        "region": "eu-west-1",
        "endpoint_url": "https://dynamodb.eu-west-1.amazonaws.com",
        "status": "healthy",
        "last_latency_ms": 82.1,
        "availability_pct": 99.95,
        "location": "Europe (Dublin)"
    },
    {
        "id": "srv-gcp-us-central1",
        "name": "GCP US Central (Iowa)",
        "provider": "GCP",
        "region": "us-central1",
        "endpoint_url": "https://storage.googleapis.com",
        "status": "healthy",
        "last_latency_ms": 35.8,
        "availability_pct": 99.99,
        "location": "North America (Iowa)"
    },
    {
        "id": "srv-azure-eastus",
        "name": "Azure East US",
        "provider": "Azure",
        "region": "eastus",
        "endpoint_url": "https://management.azure.com",
        "status": "healthy",
        "last_latency_ms": 32.5,
        "availability_pct": 99.96,
        "location": "North America (Virginia)"
    },
    {
        "id": "srv-cf-edge",
        "name": "Cloudflare Global Anycast Edge",
        "provider": "Cloudflare",
        "region": "global-anycast",
        "endpoint_url": "https://1.1.1.1/cdn-cgi/trace",
        "status": "healthy",
        "last_latency_ms": 14.2,
        "availability_pct": 100.0,
        "location": "Global Nearest Edge"
    },
    {
        "id": "srv-gcp-asia-east1",
        "name": "GCP Asia East (Taiwan)",
        "provider": "GCP",
        "region": "asia-east1",
        "endpoint_url": "https://dns.google/resolve?name=example.com",
        "status": "healthy",
        "last_latency_ms": 145.0,
        "availability_pct": 99.91,
        "location": "Asia Pacific (Changhua)"
    }
]

# Default Settings
DEFAULT_SETTINGS = {
    "warning_latency_threshold": 80.0,
    "critical_latency_threshold": 150.0,
    "jitter_threshold": 25.0,
    "packet_loss_threshold": 5.0,
    "monitoring_interval_sec": 3,
    "default_endpoint": "https://1.1.1.1/cdn-cgi/trace",
    "theme": "dark"
}

class DatabaseManager:
    def __init__(self):
        self.is_mongodb_connected = False
        self.client = None
        self.db = None
        self._init_connection()
        self._init_local_store()

    def _init_connection(self):
        try:
            import pymongo
            # Try to connect with a short timeout to see if MongoDB is actively running
            client = pymongo.MongoClient(MONGODB_URI, serverSelectionTimeoutMS=1500)
            client.admin.command('ping')
            self.client = client
            self.db = client[DB_NAME]
            self.is_mongodb_connected = True
            print(f"[DatabaseManager] Connected successfully to MongoDB at {MONGODB_URI}")
        except Exception as e:
            self.is_mongodb_connected = False
            print(f"[DatabaseManager] MongoDB not reachable ({e}). Gracefully running in High-Performance Local JSON Database Mode.")

    def _init_local_store(self):
        if not os.path.exists(LOCAL_STORE_PATH):
            initial_data = {
                "latency_history": [],
                "prediction_history": [],
                "alerts": [],
                "servers": DEFAULT_SERVERS,
                "settings": DEFAULT_SETTINGS
            }
            with open(LOCAL_STORE_PATH, "w", encoding="utf-8") as f:
                json.dump(initial_data, f, indent=2)

    def _read_local_store(self) -> Dict[str, Any]:
        try:
            with open(LOCAL_STORE_PATH, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return {
                "latency_history": [],
                "prediction_history": [],
                "alerts": [],
                "servers": DEFAULT_SERVERS,
                "settings": DEFAULT_SETTINGS
            }

    def _write_local_store(self, data: Dict[str, Any]):
        with open(LOCAL_STORE_PATH, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)

    def get_status(self) -> Dict[str, Any]:
        return {
            "mode": "MongoDB" if self.is_mongodb_connected else "Local Database (Fallback JSON Store)",
            "connected": self.is_mongodb_connected,
            "database_name": DB_NAME if self.is_mongodb_connected else "local_store.json",
            "storage_path": LOCAL_STORE_PATH
        }

    # ================= Latency History =================
    def save_latency_record(self, record: Dict[str, Any]):
        if "id" not in record:
            record["id"] = str(uuid.uuid4())
        if "timestamp" not in record:
            record["timestamp"] = datetime.datetime.now(datetime.timezone.utc).isoformat()

        if self.is_mongodb_connected:
            try:
                rec_copy = record.copy()
                self.db["latency_history"].insert_one(rec_copy)
                return record
            except Exception as e:
                print(f"[Database] MongoDB save error: {e}")

        data = self._read_local_store()
        data["latency_history"].append(record)
        # Keep last 5000 records to prevent memory bloat
        if len(data["latency_history"]) > 5000:
            data["latency_history"] = data["latency_history"][-5000:]
        self._write_local_store(data)
        return record

    def get_latency_history(self, limit: int = 100, hours: Optional[int] = None, endpoint: Optional[str] = None) -> List[Dict[str, Any]]:
        if self.is_mongodb_connected:
            try:
                query = {}
                if endpoint:
                    query["endpoint"] = endpoint
                if hours:
                    cutoff = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=hours)).isoformat()
                    query["timestamp"] = {"$gte": cutoff}
                cursor = self.db["latency_history"].find(query, {"_id": 0}).sort("timestamp", -1).limit(limit)
                records = list(cursor)
                records.reverse()
                return records
            except Exception as e:
                print(f"[Database] MongoDB fetch error: {e}")

        data = self._read_local_store()
        records = data.get("latency_history", [])
        if endpoint:
            records = [r for r in records if r.get("endpoint") == endpoint]
        if hours:
            cutoff = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=hours)).isoformat()
            records = [r for r in records if r.get("timestamp", "") >= cutoff]
        
        return records[-limit:]

    # ================= Predictions =================
    def save_prediction(self, prediction: Dict[str, Any]):
        if "id" not in prediction:
            prediction["id"] = str(uuid.uuid4())
        if "timestamp" not in prediction:
            prediction["timestamp"] = datetime.datetime.now(datetime.timezone.utc).isoformat()

        if self.is_mongodb_connected:
            try:
                self.db["predictions"].insert_one(prediction.copy())
                return prediction
            except Exception as e:
                print(f"[Database] MongoDB save prediction error: {e}")

        data = self._read_local_store()
        data["prediction_history"].append(prediction)
        if len(data["prediction_history"]) > 100:
            data["prediction_history"] = data["prediction_history"][-100:]
        self._write_local_store(data)
        return prediction

    def get_latest_prediction(self) -> Optional[Dict[str, Any]]:
        if self.is_mongodb_connected:
            try:
                rec = self.db["predictions"].find_one({}, {"_id": 0}, sort=[("timestamp", -1)])
                if rec:
                    return rec
            except Exception as e:
                print(f"[Database] MongoDB fetch latest prediction error: {e}")

        data = self._read_local_store()
        predictions = data.get("prediction_history", [])
        return predictions[-1] if predictions else None

    # ================= Alerts =================
    def save_alert(self, alert: Dict[str, Any]):
        if "id" not in alert:
            alert["id"] = str(uuid.uuid4())
        if "timestamp" not in alert:
            alert["timestamp"] = datetime.datetime.now(datetime.timezone.utc).isoformat()
        if "acknowledged" not in alert:
            alert["acknowledged"] = False

        if self.is_mongodb_connected:
            try:
                self.db["alerts"].insert_one(alert.copy())
                return alert
            except Exception as e:
                print(f"[Database] MongoDB save alert error: {e}")

        data = self._read_local_store()
        data["alerts"].append(alert)
        if len(data["alerts"]) > 500:
            data["alerts"] = data["alerts"][-500:]
        self._write_local_store(data)
        return alert

    def get_alerts(self, limit: int = 50, acknowledged: Optional[bool] = None) -> List[Dict[str, Any]]:
        if self.is_mongodb_connected:
            try:
                query = {}
                if acknowledged is not None:
                    query["acknowledged"] = acknowledged
                cursor = self.db["alerts"].find(query, {"_id": 0}).sort("timestamp", -1).limit(limit)
                return list(cursor)
            except Exception as e:
                print(f"[Database] MongoDB fetch alerts error: {e}")

        data = self._read_local_store()
        alerts = data.get("alerts", [])
        if acknowledged is not None:
            alerts = [a for a in alerts if a.get("acknowledged") == acknowledged]
        # Return sorted descending by timestamp
        return list(reversed(alerts[-limit:]))

    def acknowledge_alert(self, alert_id: str) -> bool:
        if self.is_mongodb_connected:
            try:
                res = self.db["alerts"].update_one({"id": alert_id}, {"$set": {"acknowledged": True}})
                return res.modified_count > 0
            except Exception as e:
                print(f"[Database] MongoDB ack alert error: {e}")

        data = self._read_local_store()
        for alert in data.get("alerts", []):
            if alert.get("id") == alert_id:
                alert["acknowledged"] = True
                self._write_local_store(data)
                return True
        return False

    def clear_alerts(self) -> bool:
        if self.is_mongodb_connected:
            try:
                self.db["alerts"].delete_many({})
                return True
            except Exception as e:
                print(f"[Database] MongoDB clear alerts error: {e}")

        data = self._read_local_store()
        data["alerts"] = []
        self._write_local_store(data)
        return True

    # ================= Cloud Servers =================
    def get_servers(self) -> List[Dict[str, Any]]:
        if self.is_mongodb_connected:
            try:
                servers = list(self.db["servers"].find({}, {"_id": 0}))
                if servers:
                    return servers
            except Exception as e:
                print(f"[Database] MongoDB fetch servers error: {e}")

        data = self._read_local_store()
        servers = data.get("servers", [])
        if not servers:
            data["servers"] = DEFAULT_SERVERS
            self._write_local_store(data)
            servers = DEFAULT_SERVERS
        return servers

    def add_server(self, server: Dict[str, Any]) -> Dict[str, Any]:
        if "id" not in server:
            server["id"] = f"srv-{str(uuid.uuid4())[:8]}"
        if "status" not in server:
            server["status"] = "healthy"
        if "last_latency_ms" not in server:
            server["last_latency_ms"] = 35.0
        if "availability_pct" not in server:
            server["availability_pct"] = 99.95

        if self.is_mongodb_connected:
            try:
                self.db["servers"].insert_one(server.copy())
            except Exception as e:
                print(f"[Database] MongoDB add server error: {e}")

        data = self._read_local_store()
        data["servers"].append(server)
        self._write_local_store(data)
        return server

    def update_server(self, server_id: str, updates: Dict[str, Any]) -> bool:
        if self.is_mongodb_connected:
            try:
                res = self.db["servers"].update_one({"id": server_id}, {"$set": updates})
                return res.modified_count > 0
            except Exception as e:
                print(f"[Database] MongoDB update server error: {e}")

        data = self._read_local_store()
        for s in data.get("servers", []):
            if s.get("id") == server_id:
                s.update(updates)
                self._write_local_store(data)
                return True
        return False

    def delete_server(self, server_id: str) -> bool:
        if self.is_mongodb_connected:
            try:
                res = self.db["servers"].delete_one({"id": server_id})
                return res.deleted_count > 0
            except Exception as e:
                print(f"[Database] MongoDB delete server error: {e}")

        data = self._read_local_store()
        before_count = len(data.get("servers", []))
        data["servers"] = [s for s in data.get("servers", []) if s.get("id") != server_id]
        if len(data["servers"]) < before_count:
            self._write_local_store(data)
            return True
        return False

    # ================= Settings =================
    def get_settings(self) -> Dict[str, Any]:
        if self.is_mongodb_connected:
            try:
                s = self.db["settings"].find_one({"_id": "app_settings"}, {"_id": 0})
                if s:
                    return s
            except Exception as e:
                print(f"[Database] MongoDB fetch settings error: {e}")

        data = self._read_local_store()
        settings = data.get("settings", DEFAULT_SETTINGS)
        return settings

    def update_settings(self, updates: Dict[str, Any]) -> Dict[str, Any]:
        current = self.get_settings()
        current.update(updates)

        if self.is_mongodb_connected:
            try:
                self.db["settings"].update_one({"_id": "app_settings"}, {"$set": current}, upsert=True)
            except Exception as e:
                print(f"[Database] MongoDB update settings error: {e}")

        data = self._read_local_store()
        data["settings"] = current
        self._write_local_store(data)
        return current

    def seed_data(self, records: List[Dict[str, Any]]):
        if self.is_mongodb_connected:
            try:
                # Clear existing and insert
                self.db["latency_history"].delete_many({})
                if records:
                    self.db["latency_history"].insert_many([r.copy() for r in records])
            except Exception as e:
                print(f"[Database] MongoDB seed error: {e}")

        data = self._read_local_store()
        data["latency_history"] = records
        self._write_local_store(data)
        print(f"[DatabaseManager] Seeded {len(records)} latency history records.")

db = DatabaseManager()

