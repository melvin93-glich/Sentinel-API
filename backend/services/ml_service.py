import hashlib
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib
import numpy as np
from sklearn.ensemble import IsolationForest

FEATURE_FIELDS = [
    "requests_per_minute",
    "avg_interval",
    "endpoint_diversity",
    "failed_ratio",
    "session_duration",
    "rate_limit_violations",
    "honeypot_hits",
]
FEATURE_SCHEMA_VERSION = "1"


class MLService:
    def __init__(self, mongo, model_dir: Path):
        self.mongo = mongo
        self.model_dir = model_dir
        self.model_dir.mkdir(parents=True, exist_ok=True)
        self._models: dict[str, IsolationForest] = {}

    def _get_model_path(self, owner_id: str) -> Path:
        return self.model_dir / f"isolation_forest_{owner_id}.joblib"

    def train(self, owner_id: str, rows: list[dict[str, Any]]) -> dict[str, Any]:
        if len(rows) < 50:
            raise ValueError("At least 50 feature rows are required to train the anomaly model.")
        matrix = np.array([[float(row.get(feature, 0)) for feature in FEATURE_FIELDS] for row in rows], dtype=float)
        model = IsolationForest(n_estimators=150, contamination=0.06, random_state=42)
        model.fit(matrix)
        
        path = self._get_model_path(owner_id)
        joblib.dump(model, path)
        self._models[owner_id] = model
        
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        metadata = {
            "owner_id": owner_id,
            "feature_schema_version": FEATURE_SCHEMA_VERSION,
            "feature_fields": FEATURE_FIELDS,
            "sample_count": len(rows),
            "artifact_sha256": digest,
            "created_at": datetime.now(timezone.utc),
            "random_state": 42,
            "contamination": 0.06,
            "active": True,
        }
        self.mongo.db.ml_models.update_many({"owner_id": owner_id, "active": True}, {"$set": {"active": False}})
        self.mongo.db.ml_models.insert_one(metadata)
        return {key: value for key, value in metadata.items() if key != "artifact_sha256"}

    def predict(self, owner_id: str, features: dict[str, Any]) -> dict[str, Any]:
        model = self._load_model(owner_id)
        if model is None:
            return {"available": False, "anomaly": False, "score": None}
        matrix = np.array([[float(features.get(feature, 0)) for feature in FEATURE_FIELDS]], dtype=float)
        decision = float(model.decision_function(matrix)[0])
        anomaly = bool(model.predict(matrix)[0] == -1)
        return {"available": True, "anomaly": anomaly, "score": round(decision, 4)}

    def status(self, owner_id: str) -> dict[str, Any]:
        metadata = self.mongo.db.ml_models.find_one({"owner_id": owner_id, "active": True}, {"_id": 0})
        return {"trained": self._load_model(owner_id) is not None, "feature_schema_version": FEATURE_SCHEMA_VERSION, "metadata": metadata}

    def _load_model(self, owner_id: str) -> IsolationForest | None:
        if owner_id in self._models:
            return self._models[owner_id]
        metadata = self.mongo.db.ml_models.find_one({"owner_id": owner_id, "active": True})
        path = self._get_model_path(owner_id)
        if metadata is None or not path.exists():
            return None
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        if digest != metadata.get("artifact_sha256"):
            return None
        model = joblib.load(path)
        self._models[owner_id] = model
        return model
