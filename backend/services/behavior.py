import math
import time
from typing import Any, Callable


class BehaviorTracker:
    def __init__(self, redis_client, clock: Callable[[], int] | None = None):
        self.redis = redis_client
        self.clock = clock or (lambda: time.time_ns() // 1_000_000)

    def observe(self, client_id: str, endpoint: str, status_code: int, rate_limited: bool, honeypot_hit: bool) -> dict[str, Any]:
        now = self.clock()
        minute = now // 60_000
        session_key = f"sentinel:behavior:session:{client_id}"
        minute_key = f"sentinel:behavior:rpm:{client_id}:{minute}"
        endpoint_key = f"sentinel:behavior:endpoints:{client_id}:{minute}"
        session = self.redis.hgetall(session_key)
        last_seen = int(session.get("last_seen", now))
        samples = int(session.get("interval_samples", 0))
        interval_sum = float(session.get("interval_sum", 0))
        interval_squared_sum = float(session.get("interval_squared_sum", 0))
        interval = max(0, now - last_seen)
        if session:
            samples += 1
            interval_sum += interval
            interval_squared_sum += interval * interval

        pipe = self.redis.pipeline()
        pipe.incr(minute_key)
        pipe.expire(minute_key, 120)
        pipe.sadd(endpoint_key, endpoint)
        pipe.expire(endpoint_key, 120)
        pipe.hset(session_key, mapping={
            "session_start": session.get("session_start", now),
            "last_seen": now,
            "interval_samples": samples,
            "interval_sum": interval_sum,
            "interval_squared_sum": interval_squared_sum,
        })
        if status_code >= 400:
            pipe.hincrby(session_key, "failed_requests", 1)
        pipe.hincrby(session_key, "total_requests", 1)
        if rate_limited:
            pipe.hincrby(session_key, "rate_limit_violations", 1)
        if honeypot_hit:
            pipe.hincrby(session_key, "honeypot_hits", 1)
        pipe.expire(session_key, 3600)
        pipe.execute()

        updated = self.redis.hgetall(session_key)
        requests_per_minute = int(self.redis.get(minute_key) or 0)
        diversity = int(self.redis.scard(endpoint_key))
        total = max(1, int(updated.get("total_requests", 1)))
        failed = int(updated.get("failed_requests", 0))
        samples = int(updated.get("interval_samples", 0))
        interval_sum = float(updated.get("interval_sum", 0))
        interval_squared_sum = float(updated.get("interval_squared_sum", 0))
        average_interval = interval_sum / samples if samples else 0
        variance = max(0, (interval_squared_sum / samples) - average_interval ** 2) if samples else 0
        coefficient_of_variation = math.sqrt(variance) / average_interval if average_interval else 1
        session_start = int(updated.get("session_start", now))
        return {
            "requests_per_minute": requests_per_minute,
            "avg_interval": round(average_interval, 2),
            "endpoint_diversity": diversity,
            "failed_ratio": round(failed / total, 4),
            "session_duration": max(0, (now - session_start) / 1000),
            "rate_limit_violations": int(updated.get("rate_limit_violations", 0)),
            "honeypot_hits": int(updated.get("honeypot_hits", 0)),
            "regular_timing": samples >= 6 and coefficient_of_variation < 0.08,
        }
