"""Session provider managing active runtime & agent. Mirrors frontend/src/app/session/AppSessionProvider.tsx."""
from rest_framework.decorators import api_view
from src.core.http.http_client import json_ok
from src.shared.models.domain import RuntimeConfig, VALID_AGENTS, VALID_RUNTIMES


def get_session_state() -> dict:
    config = RuntimeConfig.get_solo()
    return {
        "runtime_mode": config.runtime_mode,
        "runtime_label": (
            "Docker + PostgreSQL" if config.runtime_mode == "docker_postgres" else "Local SQLite"
        ),
        "active_agent": config.active_agent,
        "updated_at": config.updated_at.isoformat() if config.updated_at else "",
    }


@api_view(["GET", "POST"])
def api_config_runtime(request):
    config = RuntimeConfig.get_solo()
    if request.method == "POST":
        requested_runtime = request.data.get("runtime_mode")
        requested_agent = request.data.get("active_agent")
        changed_fields = []

        if requested_runtime is not None:
            if requested_runtime in VALID_RUNTIMES:
                config.runtime_mode = requested_runtime
                changed_fields.append("runtime_mode")
        elif requested_agent is None:
            config.runtime_mode = (
                "local_sqlite"
                if config.runtime_mode == "docker_postgres"
                else "docker_postgres"
            )
            changed_fields.append("runtime_mode")

        if requested_agent in VALID_AGENTS:
            config.active_agent = requested_agent
            changed_fields.append("active_agent")

        if changed_fields:
            changed_fields.append("updated_at")
            config.save(update_fields=changed_fields)

    return json_ok(get_session_state())
