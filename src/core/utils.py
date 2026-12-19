"""Core utility helpers. Mirrors frontend/src/core/utils.ts."""
import random
import time
from django.utils import timezone


def make_id() -> int:
    return int(time.time() * 1000) + random.randint(0, 999)


def short_hash() -> str:
    hex_chars = "0123456789abcdef"
    a = "".join(random.choice(hex_chars) for _ in range(8))
    b = "".join(random.choice(hex_chars) for _ in range(4))
    return f"{a}...{b}"


def format_timestamp(dt) -> str:
    if dt is None:
        return ""
    now = timezone.now()
    if (now - dt).total_seconds() < 60:
        return "Just now"
    local_dt = timezone.localtime(dt)
    hour = local_dt.hour % 12 or 12
    minute = f"{local_dt.minute:02d}"
    meridiem = "AM" if local_dt.hour < 12 else "PM"
    return f"{hour}:{minute} {meridiem}"
