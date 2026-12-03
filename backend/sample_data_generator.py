import math
import random
import datetime
from typing import List, Dict, Any

def generate_sample_latency_data(hours: int = 48, interval_minutes: int = 15) -> List[Dict[str, Any]]:
    """
    Generates realistic historical cloud network telemetry data for training and visualization.
    Includes diurnal cycles, random noise, and occasional network congestion events.
    Clearly labeled with is_simulated: True.
    """
    records = []
    now = datetime.datetime.now(datetime.timezone.utc)
    total_steps = int((hours * 60) / interval_minutes)

    endpoints = [
        {"name": "https://1.1.1.1/cdn-cgi/trace", "base": 18.0, "jitter_base": 2.2},
        {"name": "https://dynamodb.us-east-1.amazonaws.com", "base": 32.0, "jitter_base": 3.5},
        {"name": "https://storage.googleapis.com", "base": 38.0, "jitter_base": 4.0},
        {"name": "https://management.azure.com", "base": 35.0, "jitter_base": 3.8}
    ]

    for step in range(total_steps):
        # Go backwards from now
        t = now - datetime.timedelta(minutes=(total_steps - step) * interval_minutes)
        hour = t.hour + t.minute / 60.0
        
        # Diurnal pattern: peak traffic between 13:00 and 19:00 UTC
        diurnal_factor = 1.0 + 0.35 * math.sin((hour - 8.0) * math.pi / 12.0) if 8 <= hour <= 20 else 0.95
        
        # Inject occasional congestion events (e.g. at step 45, 110, 155)
        is_spike = False
        spike_magnitude = 0.0
        if step % 35 == 12 or step % 50 == 28:
            is_spike = True
            spike_magnitude = random.uniform(45.0, 110.0)

        for ep in endpoints:
            base = ep["base"]
            jitter_base = ep["jitter_base"]
            
            # Compute latency
            noise = random.gauss(0, 1.8)
            latency = max(5.0, base * diurnal_factor + noise + spike_magnitude)
            
            # Compute jitter: higher during spikes
            jitter = max(0.5, jitter_base * (3.5 if is_spike else 1.0) + random.uniform(0.1, 2.0))
            
            # Compute packet loss: 0% mostly, but 1-7% during spikes
            if is_spike:
                packet_loss = round(random.uniform(1.5, 6.8), 2)
                status = "degraded" if latency > 80 else "healthy"
                if latency > 130:
                    status = "critical"
            else:
                packet_loss = round(random.uniform(0.0, 0.4), 2) if random.random() < 0.15 else 0.0
                status = "healthy"

            # Download speed (Mbps): inversely proportional to latency and congestion
            base_speed = 120.0
            speed_penalty = (latency / 40.0) * 15.0
            download_speed = max(10.0, round(base_speed - speed_penalty + random.uniform(-5.0, 5.0), 1))

            records.append({
                "timestamp": t.isoformat(),
                "endpoint": ep["name"],
                "latency_ms": round(latency, 2),
                "jitter_ms": round(jitter, 2),
                "packet_loss_pct": packet_loss,
                "download_speed_mbps": download_speed,
                "status": status,
                "is_simulated": True,
                "notes": "Generated historical benchmark dataset for ML model training"
            })

    return records

if __name__ == "__main__":
    data = generate_sample_latency_data(hours=24, interval_minutes=15)
    print(f"Generated {len(data)} telemetry records. Sample: {data[0]}")

