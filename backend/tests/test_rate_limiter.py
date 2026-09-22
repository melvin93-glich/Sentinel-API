from services.rate_limiter import SCALE, TokenBucketMath


def test_bucket_allows_cost_and_deducts_tokens():
    allowed, tokens, timestamp, retry_after = TokenBucketMath.consume(10 * SCALE, 1_000, 1_000, capacity=10, refill_rate=2, cost=3)
    assert allowed is True
    assert tokens == 7 * SCALE
    assert timestamp == 1_000
    assert retry_after == 0


def test_bucket_refills_deterministically():
    allowed, tokens, timestamp, _ = TokenBucketMath.consume(2 * SCALE, 1_000, 3_000, capacity=10, refill_rate=2, cost=5)
    assert allowed is True
    assert tokens == SCALE
    assert timestamp == 3_000


def test_denied_bucket_reports_exact_retry_window():
    allowed, tokens, _, retry_after = TokenBucketMath.consume(0, 5_000, 5_000, capacity=10, refill_rate=2, cost=3)
    assert allowed is False
    assert tokens == 0
    assert retry_after == 1_500


def test_clock_rollback_does_not_deplete_or_refill():
    allowed, tokens, timestamp, _ = TokenBucketMath.consume(5 * SCALE, 8_000, 7_000, capacity=10, refill_rate=2, cost=2)
    assert allowed is True
    assert tokens == 3 * SCALE
    assert timestamp == 8_000
