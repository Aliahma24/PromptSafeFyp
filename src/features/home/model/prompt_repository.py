"""Repository for evaluating commands. Mirrors frontend/src/features/home/model/prompt.repository.ts."""
from django.db import transaction
from src.core.realtime import live_event_bus
from src.features.approvals.model.approval_mapper import map_approval_model_to_dto
from src.mocks.mock_database import add_activity
from src.mocks.mock_prompt_interpreter import evaluate_command_mock
from src.shared.models.domain import Approval
from .prompt_mapper import map_evaluation_outcome


@transaction.atomic
def evaluate_prompt_command(command: str, action_type: str, agent: str) -> dict:
    result = evaluate_command_mock(command, action_type, agent)
    approval_dto = None

    if result["decision"] == "REVIEW" and "approval_data" in result:
        approval = Approval.objects.create(**result["approval_data"], status="pending")
        add_activity(agent, f"{approval.title} (Queued for review)", "Pending")
        live_event_bus.publish("approval.created")
        approval_dto = map_approval_model_to_dto(approval)
    elif result["decision"] == "BLOCK":
        add_activity(agent, f"Blocked {action_type.upper()} command: {command[:60]}", "Blocked")
    else:
        add_activity(agent, f"Allowed safe {action_type.upper()} command: {command[:60]}", "Allowed")

    return map_evaluation_outcome(result, approval_dto)
