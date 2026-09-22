import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from random import Random

from dotenv import load_dotenv

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
load_dotenv(Path(__file__).resolve().parents[1] / ".env")

from config import Config
from models.database import MongoStore
from services.gateway import DEFAULT_ENDPOINT_COSTS
from services.security import hash_password, issue_api_key

randomizer = Random(42)
config = Config.from_env()
mongo = MongoStore(config.mongo_uri, config.mongo_db_name)
mongo.ensure_indexes()
now = datetime.now(timezone.utc)

user = mongo.db.users.find_one({"email": "demo@sentinel.local"})
if user is None:
    user = {"email": "demo@sentinel.local", "password_hash": hash_password("sentinel-demo-password"), "created_at": now}
    user["_id"] = mongo.db.users.insert_one(user).inserted_id
    print("Created demo user: demo@sentinel.local / sentinel-demo-password")
owner_id = str(user["_id"])

client = mongo.db.api_clients.find_one({"owner_id": owner_id, "name": "Northstar Payments"})
if client is None:
    issued = issue_api_key(config.api_key_pepper)
    client = {
        "owner_id": owner_id, "name": "Northstar Payments", "base_url": "http://127.0.0.1:5000",
        "key_prefix": issued.key_prefix, "key_hash": issued.key_hash, "status": "active",
        "rate_limit": {"bucket_size": config.default_bucket_size, "refill_rate": config.default_refill_rate},
        "endpoint_costs": dict(DEFAULT_ENDPOINT_COSTS), "created_at": now, "updated_at": now,
    }
    client["_id"] = mongo.db.api_clients.insert_one(client).inserted_id
    print(f"Demo API key (copy now): {issued.raw_key}")
else:
    print("Demo client already exists. Create or rotate a key in API Management if needed.")

if not mongo.db.audit_logs.find_one({"resource": "seed-v1"}):
    events = []
    endpoints = ["profile", "data", "login", "transfer"]
    for index in range(240):
        timestamp = now - timedelta(minutes=randomizer.randint(1, 720), seconds=randomizer.randint(0, 59))
        score = max(0, min(100, int(randomizer.gauss(17, 12))))
        if index % 37 == 0:
            score = randomizer.randint(64, 95)
        level = "ALLOW" if score <= 30 else "RATE_LIMIT" if score <= 60 else "HIGH" if score <= 80 else "CRITICAL"
        action = "ALLOW" if level == "ALLOW" else "RATE_LIMIT" if level == "RATE_LIMIT" else "THROTTLE_CHALLENGE" if level == "HIGH" else "BLOCK"
        endpoint = randomizer.choice(endpoints)
        breakdown = [] if score <= 30 else [{"signal": "burst" if index % 2 else "failed_requests", "points": score, "reason": "Seeded demo signal."}]
        events.append({
            "request_id": f"seed-{index:04d}", "owner_id": owner_id, "client_id": str(client["_id"]), "client_name": client["name"],
            "endpoint": endpoint, "method": "GET" if endpoint in {"profile", "data"} else "POST", "status_code": 200 if action == "ALLOW" else 429,
            "decision": action, "risk_score": score, "risk_level": level, "breakdown": breakdown,
            "features": {"requests_per_minute": randomizer.randint(2, 120), "avg_interval": randomizer.randint(100, 4000), "endpoint_diversity": randomizer.randint(1, 8), "failed_ratio": round(randomizer.random() * 0.5, 2), "session_duration": randomizer.randint(60, 3600), "rate_limit_violations": 0, "honeypot_hits": 0},
            "ml": {"available": False, "anomaly": False, "score": None}, "payload_markers": [], "ip_hash": "seeded", "response_time_ms": randomizer.randint(42, 180), "simulation_id": None, "timestamp": timestamp,
        })
    mongo.db.requests.insert_many(events)
    incidents = [{"owner_id": owner_id, "client_id": str(client["_id"]), "client_name": client["name"], "request_id": "seed-0000", "title": "Burst detected on transfer", "severity": "HIGH", "status": "open", "risk_score": 74, "breakdown": [{"signal": "burst", "points": 30, "reason": "Seeded demo signal."}], "created_at": now - timedelta(minutes=18), "updated_at": now - timedelta(minutes=18)}]
    mongo.db.incidents.insert_many(incidents)
    mongo.db.honeypot_events.insert_one({"owner_id": owner_id, "client_id": str(client["_id"]), "request_id": "seed-0000", "endpoint": "/api/honeypot/debug", "timestamp": now - timedelta(minutes=11)})
    mongo.db.audit_logs.insert_one({"owner_id": owner_id, "action": "seed.complete", "resource": "seed-v1", "metadata": {"events": len(events)}, "timestamp": now})
    print(f"Seeded {len(events)} historical requests and an incident.")
else:
    print("Seed data already exists.")
