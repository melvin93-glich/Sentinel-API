import argparse
import os
import time
from itertools import cycle

import requests
from dotenv import load_dotenv

load_dotenv()

SCENARIOS = {
    "normal": [("GET", "/api/profile", None), ("GET", "/api/data", None)],
    "request_burst": [("POST", "/api/transfer", {"amount": 42, "destination": "vendor_demo"})],
    "distributed_ips": [("GET", "/api/profile", None), ("GET", "/api/data", None)],
    "session_reuse": [("POST", "/api/login", {"username": "admin", "password": "incorrect"})],
    "timing_anomaly": [("GET", "/api/profile", None), ("GET", "/api/data", None), ("GET", "/api/honeypot/debug", None)],
}

parser = argparse.ArgumentParser(description="Run a controlled SentinelAPI demo-lab scenario.")
parser.add_argument("scenario", choices=SCENARIOS)
parser.add_argument("--intensity", type=int, default=4, choices=range(1, 11))
args = parser.parse_args()

base_url = os.getenv("SENTINEL_API_URL", "http://127.0.0.1:5000").rstrip("/")
api_key = os.getenv("SENTINEL_API_KEY", "")
shared_secret = os.getenv("SIMULATOR_SHARED_SECRET", "sentinel-local-simulator-secret")
if not api_key:
    raise SystemExit("Set SENTINEL_API_KEY in simulator/.env before running a scenario.")

routes = cycle(SCENARIOS[args.scenario])
interval = (0.9 if args.scenario == "normal" else 0.14) / min(args.intensity, 4)
for index in range(args.intensity * 24):
    method, path, body = next(routes)
    headers = {"X-API-Key": api_key, "X-Sentinel-Simulator": shared_secret, "X-Sentinel-Simulation-Id": "cli-demo"}
    if args.scenario == "distributed_ips":
        headers["X-Forwarded-For"] = f"198.51.100.{(index % 180) + 1}"
    try:
        response = requests.request(method, f"{base_url}{path}", headers=headers, json=body, timeout=4)
        print(f"{method:4} {path:26} -> {response.status_code} risk={response.headers.get('X-Sentinel-Risk', '-')}")
    except requests.RequestException as error:
        print(f"Request failed: {error}")
    time.sleep(interval)
