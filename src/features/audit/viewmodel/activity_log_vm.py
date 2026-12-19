"""Activity Log ViewModel. Mirrors frontend/src/features/audit/viewmodel/useActivityLogViewModel.ts."""
from rest_framework.decorators import api_view
from src.core.http.http_client import json_ok
from src.core.utils import format_timestamp
from src.features.audit.model.audit_dto import AuditDto
from src.features.audit.model.audit_repository import list_activities


def get_activity_log_view_state() -> dict:
    items = [
        {
            "id": a.id,
            "occurred_at": a.occurred_at.isoformat(),
            "time": format_timestamp(a.occurred_at),
            "agent": a.agent,
            "description": a.description,
            "hash_short": a.hash_short,
            "status": a.status,
        }
        for a in list_activities()
    ]
    return {"items": items}


@api_view(["GET"])
def api_audit(request):
    return json_ok(AuditDto(list_activities(), many=True).data)
