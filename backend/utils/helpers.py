"""Shared backend utility functions."""
import re
import uuid
from datetime import datetime
from typing import Optional

def is_valid_uuid(val: str) -> bool:
    try:
        uuid.UUID(str(val))
        return True
    except ValueError:
        return False

def sanitize_string(s: str, max_len: int = 500) -> str:
    """Strip dangerous chars and truncate."""
    if not s:
        return ""
    # Remove null bytes and control characters
    s = re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]', '', s)
    return s[:max_len].strip()

def calculate_grade(score: float) -> str:
    if score >= 90: return "A"
    if score >= 80: return "B"
    if score >= 70: return "C"
    if score >= 60: return "D"
    return "F"

def fmt_duration(seconds: int) -> str:
    m, s = divmod(seconds, 60)
    return f"{m:02d}:{s:02d}"

def safe_float(val, default: float = 0.0) -> float:
    try:
        return float(val)
    except (TypeError, ValueError):
        return default

def paginate(query, page: int, per_page: int):
    """Apply pagination to a SQLAlchemy query."""
    total = query.count()
    items = query.offset((page - 1) * per_page).limit(per_page).all()
    return {
        "items": items,
        "total": total,
        "page": page,
        "per_page": per_page,
        "pages": max(1, (total + per_page - 1) // per_page),
    }

def mask_email(email: str) -> str:
    """Mask email for logging: john@example.com -> j***@example.com"""
    if not email or '@' not in email:
        return email
    local, domain = email.split('@', 1)
    return f"{local[0]}***@{domain}"

def utc_now() -> datetime:
    return datetime.utcnow()
