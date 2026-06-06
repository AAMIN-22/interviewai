"""
Simple in-memory rate limiter middleware.
For production use Redis-backed rate limiting (e.g. slowapi).
"""
from fastapi import Request, HTTPException
from collections import defaultdict
from datetime import datetime, timedelta
import asyncio

# In-memory store: ip -> list of request timestamps
_request_log: dict[str, list] = defaultdict(list)
_lock = asyncio.Lock()

async def rate_limit_middleware(request: Request, call_next):
    """
    Sliding window rate limiter.
    Default: 100 requests/minute per IP.
    Login endpoint: 10 requests/minute per IP.
    """
    ip = request.client.host if request.client else "unknown"
    path = request.url.path

    # Stricter limits for auth endpoints
    if "/auth/login" in path or "/auth/register" in path:
        limit, window = 10, 60
    elif "/admin/" in path:
        limit, window = 60, 60
    else:
        limit, window = 100, 60

    now = datetime.utcnow()
    cutoff = now - timedelta(seconds=window)

    async with _lock:
        # Clean old entries
        _request_log[ip] = [t for t in _request_log[ip] if t > cutoff]

        if len(_request_log[ip]) >= limit:
            raise HTTPException(
                status_code=429,
                detail=f"Rate limit exceeded. Max {limit} requests per {window}s."
            )
        _request_log[ip].append(now)

    response = await call_next(request)
    response.headers["X-RateLimit-Limit"] = str(limit)
    response.headers["X-RateLimit-Remaining"] = str(max(0, limit - len(_request_log[ip])))
    return response
