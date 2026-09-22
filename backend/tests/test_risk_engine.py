from services.risk_engine import RiskEngine


def test_allow_band_is_deterministic():
    assessment = RiskEngine.assess({"requests_per_minute": 10})
    assert assessment.score == 0
    assert assessment.level == "ALLOW"
    assert assessment.action == "ALLOW"


def test_rate_limit_band_uses_thresholds():
    assessment = RiskEngine.assess({"requests_per_minute": 100, "rate_limit_violations": 1})
    assert assessment.score == 31
    assert assessment.level == "RATE_LIMIT"
    assert assessment.action == "RATE_LIMIT"


def test_honeypot_always_blocks():
    assessment = RiskEngine.assess({"honeypot_hit": True})
    assert assessment.score == 100
    assert assessment.level == "CRITICAL"
    assert assessment.action == "BLOCK"


def test_signals_have_explainable_breakdown():
    assessment = RiskEngine.assess({"requests_per_minute": 90, "rate_limit_violations": 2, "ml_anomaly": True})
    signals = {entry["signal"] for entry in assessment.breakdown}
    assert {"burst", "rate_violations", "ml_anomaly"}.issubset(signals)
    assert assessment.score == 56
