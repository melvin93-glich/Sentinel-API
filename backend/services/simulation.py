import threading
import time
import uuid
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any
from urllib.parse import urlparse

import requests
from flask import current_app

from sockets.events import emit_owner_event

SCENARIOS = {
    "normal": {"label": "Normal traffic", "description": "Low-frequency, varied user activity.", "routes": [("GET", "/api/profile", None), ("GET", "/api/data", None)]},
    "request_burst": {"label": "Request burst", "description": "Rapid expensive transfers that pressure the token bucket.", "routes": [("POST", "/api/transfer", {"amount": 42, "destination": "vendor_demo"})]},
    "distributed_ips": {"label": "Distributed IPs", "description": "Repeated traffic across simulated source addresses.", "routes": [("GET", "/api/profile", None), ("GET", "/api/data", None)]},
    "session_reuse": {"label": "Session reuse", "description": "Repeated failed login attempts using the same client session.", "routes": [("POST", "/api/login", {"username": "admin", "password": "incorrect"})]},
    "timing_anomaly": {"label": "Timing anomaly", "description": "Metronomic endpoint scanning with regular intervals.", "routes": [("GET", "/api/profile", None), ("GET", "/api/data", None), ("GET", "/api/honeypot/debug", None)]},
}


@dataclass
class SimulationRun:
    simulation_id: str
    owner_id: str
    client_id: str
    scenario: str
    intensity: int
    stop_event: threading.Event


class SimulationManager:
    def __init__(self, mongo, config):
        self.mongo = mongo
        self.config = config
        self.runs: dict[str, SimulationRun] = {}      
        self.lock = threading.Lock()

    def start(self, owner_id: str, client_id: str, api_key: str, scenario: str, intensity: int) -> dict[str, Any]:
        if scenario not in SCENARIOS:
            raise ValueError("Unsupported simulation scenario.")
        if not 1 <= intensity <= 10:
            raise ValueError("Simulation intensity must be between 1 and 10.")
        parsed = urlparse(self.config.simulator_target_base_url)
        local_target = parsed.hostname in {"127.0.0.1", "localhost"}
        if parsed.scheme not in {"http", "https"} or not parsed.hostname:
            raise ValueError("The simulator target must be a valid HTTP or HTTPS URL.")
        if not local_target and not self.config.simulator_allow_remote_target:
            raise ValueError("Remote simulator targets are disabled for this environment.")
        simulation_id = str(uuid.uuid4())
        run = SimulationRun(simulation_id, owner_id, client_id, scenario, intensity, threading.Event())
        self.mongo.db.simulations.insert_one({
            "simulation_id": simulation_id,
            "owner_id": owner_id,
            "client_id": client_id,
            "scenario": scenario,
            "intensity": intensity,
            "status": "running",
            "started_at": datetime.now(timezone.utc),
        })
        with self.lock:
            self.runs[simulation_id] = run
        current_app.extensions["socketio"].start_background_task(self._run, run, api_key)
        payload = self._status_payload(run, "running")
        emit_owner_event("simulation_status", payload, owner_id)
        return payload

    def stop(self, simulation_id: str, owner_id: str) -> bool:
        with self.lock:
            run = self.runs.get(simulation_id)
        if run is None or run.owner_id != owner_id:
            return False
        run.stop_event.set()
        return True

    def list_runs(self, owner_id: str) -> list[dict[str, Any]]:
        return list(self.mongo.db.simulations.find({"owner_id": owner_id}, {"_id": 0}).sort("started_at", -1).limit(20))

    def _run(self, run: SimulationRun, api_key: str) -> None:
        definition = SCENARIOS[run.scenario]
        interval = 0.9 if run.scenario == "normal" else 0.14 if run.scenario == "request_burst" else 0.35
        interval = interval / max(1, min(run.intensity, 4))
        request_count = 0
        max_requests = run.intensity * 24
        try:
            while not run.stop_event.is_set() and request_count < max_requests:
                method, path, payload = definition["routes"][request_count % len(definition["routes"])]
                headers = {
                    "X-API-Key": api_key,
                    "X-Sentinel-Simulator": self.config.simulator_shared_secret,
                    "X-Sentinel-Simulation-Id": run.simulation_id,
                }
                if run.scenario == "distributed_ips":
                    headers["X-Forwarded-For"] = f"198.51.100.{(request_count % 180) + 1}"
                try:
                    requests.request(method, f"{self.config.simulator_target_base_url}{path}", headers=headers, json=payload, timeout=4)
                except requests.RequestException:
                    pass
                request_count += 1
                if run.stop_event.wait(interval):
                    break
        finally:
            status = "stopped" if run.stop_event.is_set() else "completed"
            self.mongo.db.simulations.update_one({"simulation_id": run.simulation_id}, {"$set": {"status": status, "finished_at": datetime.now(timezone.utc), "request_count": request_count}})
            with self.lock:
                self.runs.pop(run.simulation_id, None)
            emit_owner_event("simulation_status", self._status_payload(run, status, request_count), run.owner_id)

    @staticmethod
    def _status_payload(run: SimulationRun, status: str, request_count: int = 0) -> dict[str, Any]:
        return {"simulation_id": run.simulation_id, "scenario": run.scenario, "intensity": run.intensity, "status": status, "request_count": request_count}


def get_simulation_manager() -> SimulationManager:
    manager = current_app.extensions.get("simulation_manager")
    if manager is None:
        manager = SimulationManager(current_app.extensions["mongo"], current_app.extensions["sentinel_config"])
        current_app.extensions["simulation_manager"] = manager
    return manager
