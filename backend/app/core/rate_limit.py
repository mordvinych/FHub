import ipaddress
import threading
import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request, status


def _is_private_or_loopback(host: str) -> bool:
    try:
        addr = ipaddress.ip_address(host)
        return addr.is_private or addr.is_loopback
    except ValueError:
        return False


def get_client_ip(request: Request) -> str:
    """Resolve real client IP across trusted reverse-proxy hops (Caddy -> Nginx -> API)."""
    peer_host = request.client.host if request.client else "unknown"
    if not _is_private_or_loopback(peer_host):
        return peer_host

    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        parts = [part.strip() for part in forwarded.split(",") if part.strip()]
        for candidate in reversed(parts):
            if not _is_private_or_loopback(candidate):
                return candidate
        if parts:
            return parts[-1]

    real_ip = request.headers.get("x-real-ip")
    if real_ip:
        return real_ip.strip()

    return peer_host


class SlidingWindowLimiter:
    """Thread-safe in-memory sliding-window rate limiter with stale-key eviction."""

    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()
        self._checks = 0

    def _evict_stale(self, now: float, max_window_seconds: int) -> None:
        cutoff = now - max_window_seconds
        stale_keys = []
        for key, bucket in self._hits.items():
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if not bucket:
                stale_keys.append(key)
        for key in stale_keys:
            del self._hits[key]

    def check(
        self,
        key: str,
        *,
        limit: int,
        window_seconds: int = 60,
        detail: str = "Слишком много попыток. Попробуйте немного позже.",
    ) -> None:
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            self._checks += 1
            if self._checks % 200 == 0 or len(self._hits) > 1000:
                self._evict_stale(now, max(window_seconds, 60))

            bucket = self._hits[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= limit:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=detail,
                )
            bucket.append(now)

    def reset(self) -> None:
        """Clear all tracked rate-limit buckets (used by tests)."""
        with self._lock:
            self._hits.clear()
            self._checks = 0


rate_limiter = SlidingWindowLimiter()
