import math
import time
from dataclasses import dataclass
from typing import Callable

from redis.exceptions import NoScriptError

SCALE = 1_000_000

TOKEN_BUCKET_LUA = """
local key = KEYS[1]
local capacity = tonumber(ARGV[1])
local refill_per_second = tonumber(ARGV[2])
local cost = tonumber(ARGV[3])
local now_ms = tonumber(ARGV[4])
local ttl_seconds = tonumber(ARGV[5])

local stored_tokens = tonumber(redis.call('HGET', key, 'tokens'))
local stored_at = tonumber(redis.call('HGET', key, 'last_refill_ms'))
if not stored_tokens then stored_tokens = capacity end
if not stored_at then stored_at = now_ms end

local effective_now = math.max(now_ms, stored_at)
local elapsed = effective_now - stored_at
local replenished = math.floor((elapsed * refill_per_second) / 1000)
local tokens = math.min(capacity, stored_tokens + replenished)
local allowed = 0
local retry_after_ms = 0

if tokens >= cost then
  tokens = tokens - cost
  allowed = 1
elseif refill_per_second > 0 then
  retry_after_ms = math.ceil(((cost - tokens) * 1000) / refill_per_second)
else
  retry_after_ms = 3600000
end

redis.call('HSET', key, 'tokens', tokens, 'last_refill_ms', effective_now)
redis.call('EXPIRE', key, ttl_seconds)
return {allowed, tokens, retry_after_ms}
"""


@dataclass(frozen=True)
class RateLimitResult:
    allowed: bool
    limit: int
    remaining: int
    retry_after_seconds: int


class TokenBucketMath:
    @staticmethod
    def consume(tokens_scaled: int, last_refill_ms: int, now_ms: int, capacity: int, refill_rate: int, cost: int) -> tuple[bool, int, int, int]:
        effective_now = max(now_ms, last_refill_ms)
        replenished = ((effective_now - last_refill_ms) * refill_rate * SCALE) // 1000
        available = min(capacity * SCALE, tokens_scaled + replenished)
        cost_scaled = cost * SCALE
        if available >= cost_scaled:
            return True, available - cost_scaled, effective_now, 0
        missing = cost_scaled - available
        retry_after_ms = math.ceil(missing * 1000 / (refill_rate * SCALE)) if refill_rate else 3_600_000
        return False, available, effective_now, retry_after_ms


class RedisTokenBucket:
    def __init__(self, redis_client, clock: Callable[[], int] | None = None):
        self.redis = redis_client
        self.clock = clock or (lambda: time.time_ns() // 1_000_000)
        self._sha: str | None = None

    def consume(self, client_id: str, capacity: int, refill_rate: int, cost: int) -> RateLimitResult:
        if capacity <= 0 or refill_rate < 0 or cost <= 0:
            raise ValueError("Token bucket configuration must be positive with a non-negative refill rate.")
        now_ms = self.clock()
        ttl_seconds = max(120, math.ceil(capacity / max(refill_rate, 1)) + 60)
        arguments = [capacity * SCALE, refill_rate * SCALE, cost * SCALE, now_ms, ttl_seconds]
        bucket_key = f"sentinel:bucket:{client_id}"
        try:
            response = self.redis.evalsha(self._load_script(), 1, bucket_key, *arguments)
        except NoScriptError:
            self._sha = self.redis.script_load(TOKEN_BUCKET_LUA)
            response = self.redis.evalsha(self._sha, 1, bucket_key, *arguments)
        allowed, tokens_scaled, retry_after_ms = (int(value) for value in response)
        return RateLimitResult(
            allowed=bool(allowed),
            limit=capacity,
            remaining=max(0, tokens_scaled // SCALE),
            retry_after_seconds=max(1, math.ceil(retry_after_ms / 1000)) if not allowed else 0,
        )

    def _load_script(self) -> str:
        if self._sha is None:
            self._sha = self.redis.script_load(TOKEN_BUCKET_LUA)
        return self._sha
