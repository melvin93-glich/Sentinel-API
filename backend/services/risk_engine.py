from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class RiskAssessment:
    score: int
    level: str
    action: str
    breakdown: list[dict[str, Any]]


class RiskEngine:
    VERSION = "2026-09-21.1"

    @staticmethod
    def assess(features: dict[str, float | int | bool]) -> RiskAssessment:
        contributors: list[dict[str, Any]] = []

        def add(signal: str, points: int, reason: str) -> None:
            if points > 0:
                contributors.append({"signal": signal, "points": points, "reason": reason})

        requests_per_minute = float(features.get("requests_per_minute", 0))
        if requests_per_minute > 30:
            add("burst", min(30, round((requests_per_minute - 30) / 3)), f"{requests_per_minute:.0f} requests/minute exceeds the baseline.")

        violations = int(features.get("rate_limit_violations", 0))
        if violations:
            add("rate_violations", min(25, violations * 8), f"{violations} recent token-bucket denial(s).")

        if bool(features.get("regular_timing", False)):
            add("session_anomaly", 15, "Request timing is unusually regular for an interactive session.")

        diversity = int(features.get("endpoint_diversity", 0))
        if diversity >= 6:
            add("endpoint_scanning", min(15, 6 + diversity), f"{diversity} distinct endpoints were sampled in one minute.")

        failed_ratio = float(features.get("failed_ratio", 0))
        if failed_ratio >= 0.25:
            add("failed_requests", min(20, round(failed_ratio * 30)), f"{failed_ratio:.0%} of recent requests failed.")

        suspicious_markers = int(features.get("suspicious_markers", 0))
        if suspicious_markers:
            add("payload_probe", min(20, suspicious_markers * 8), "Known exploit probe signatures were detected.")

        if bool(features.get("honeypot_hit", False)):
            add("honeypot", 100, "A decoy endpoint was accessed.")

        if bool(features.get("ml_anomaly", False)):
            add("ml_anomaly", 20, "The trained anomaly model marked this session as outside its learned baseline.")

        score = min(100, sum(item["points"] for item in contributors))
        if score <= 30:
            level, action = "ALLOW", "ALLOW"
        elif score <= 60:
            level, action = "RATE_LIMIT", "RATE_LIMIT"
        elif score <= 80:
            level, action = "HIGH", "THROTTLE_CHALLENGE"
        else:
            level, action = "CRITICAL", "BLOCK"
        return RiskAssessment(score=score, level=level, action=action, breakdown=contributors)
