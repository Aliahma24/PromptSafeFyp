"""Application provider wiring. Mirrors frontend/src/app/AppProviders.tsx."""
from src.core.config.env import USE_MOCKS
from src.core.realtime.polling_fallback import get_nav_counts
from src.app.session.app_session_provider import get_session_state


def build_app_context(page_key: str, is_home: bool) -> dict:
    session = get_session_state()
    counts = get_nav_counts()
    return {
        "page_key": page_key,
        "is_home": is_home,
        "nav_approvals_count": counts["approvals"],
        "nav_snapshots_count": counts["snapshots"],
        "runtime_mode": session["runtime_mode"],
        "runtime_label": session["runtime_label"],
        "active_agent": session["active_agent"],
        "mcp_button_label": "MCP Demo" if USE_MOCKS else "MCP Live",
    }
