"""Prompt Composer ViewModel. Mirrors frontend/src/features/home/viewmodel/usePromptComposerViewModel.ts."""
from rest_framework import status
from rest_framework.decorators import api_view
from src.core.http.http_client import json_error, json_ok
from src.core.realtime.polling_fallback import get_nav_counts
from src.features.home.model.prompt_repository import evaluate_prompt_command
from src.shared.models.domain import RuntimeConfig, VALID_ACTION_TYPES, VALID_AGENTS

PRESETS = [
    {
        "label": "Filtered DELETE (Review)",
        "type": "sql",
        "command": "DELETE FROM users WHERE active = false AND last_login_at < NOW() - INTERVAL '365 days';",
    },
    {
        "label": "TRUNCATE Table (Block)",
        "type": "sql",
        "command": "TRUNCATE TABLE staging_events;",
    },
    {
        "label": "Read-Only SELECT (Allow)",
        "type": "sql",
        "command": "SELECT id, email FROM users WHERE active = true LIMIT 20;",
    },
    {
        "label": "Destructive rm -rf (Block)",
        "type": "shell",
        "command": "rm -rf ./data",
    },
]

MCP_CONFIG_SNIPPET = (
    '{\n'
    '  "mcpServers": {\n'
    '    "promptsafe": {\n'
    '      "command": "python",\n'
    '      "args": ["mcp_server/server.py"]\n'
    '    }\n'
    '  }\n'
    '}'
)


def get_home_view_state() -> dict:
    config = RuntimeConfig.get_solo()
    return {
        "agents": list(VALID_AGENTS),
        "active_agent": config.active_agent,
        "presets": PRESETS,
        "mcp_config": MCP_CONFIG_SNIPPET,
    }


@api_view(["POST"])
def api_actions_evaluate(request):
    command = (request.data.get("command") or "").strip()
    if not command:
        return json_error("Enter a SQL query or shell command to test.", status.HTTP_400_BAD_REQUEST)

    action_type = str(request.data.get("action_type") or "sql").lower()
    if action_type not in VALID_ACTION_TYPES:
        action_type = "sql"

    config = RuntimeConfig.get_solo()
    agent = str(request.data.get("agent") or config.active_agent)
    if agent not in VALID_AGENTS:
        agent = "Cursor"

    if config.active_agent != agent:
        config.active_agent = agent
        config.save(update_fields=["active_agent", "updated_at"])

    payload = evaluate_prompt_command(command, action_type, agent)
    payload["counts"] = get_nav_counts()
    return json_ok(payload)
