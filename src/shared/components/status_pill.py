"""Status pill renderer component. Mirrors frontend/src/shared/components/StatusPill.tsx."""
from django.utils.html import escape


def render_status_pill(tone: str, label: str) -> str:
    safe_tone = tone if tone in ("safe", "medium", "high", "blocked") else "medium"
    return f'<span class="pill-{safe_tone} px-2.5 py-0.5 rounded-full text-[11px] font-medium">{escape(label)}</span>'
