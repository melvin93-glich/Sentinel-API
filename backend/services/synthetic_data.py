import random
from typing import Any

from services.ml_service import FEATURE_FIELDS


def generate_synthetic_rows(count: int = 400, seed: int = 42) -> list[dict[str, Any]]:
    randomizer = random.Random(seed)
    rows: list[dict[str, Any]] = []
    for _ in range(count):
        is_anomalous = randomizer.random() < 0.08
        rows.append({
            "requests_per_minute": randomizer.uniform(90, 360) if is_anomalous else randomizer.uniform(2, 28),
            "avg_interval": randomizer.uniform(8, 120) if is_anomalous else randomizer.uniform(700, 12_000),
            "endpoint_diversity": randomizer.randint(6, 12) if is_anomalous else randomizer.randint(1, 4),
            "failed_ratio": randomizer.uniform(0.3, 1) if is_anomalous else randomizer.uniform(0, 0.12),
            "session_duration": randomizer.uniform(20, 180) if is_anomalous else randomizer.uniform(300, 3600),
            "rate_limit_violations": randomizer.randint(2, 12) if is_anomalous else 0,
            "honeypot_hits": randomizer.randint(1, 3) if is_anomalous else 0,
        })
    return rows
