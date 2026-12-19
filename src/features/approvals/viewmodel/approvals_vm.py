"""Approvals ViewModel. Mirrors frontend/src/features/approvals/viewmodel/useApprovalsViewModel.ts."""
from rest_framework.decorators import api_view
from src.core.http.http_client import json_ok
from src.core.realtime.polling_fallback import get_nav_counts
from src.features.approvals.model.approval_dto import ApprovalDto
from src.features.approvals.model.approval_repository import list_pending_approvals, resolve_approval
from src.features.snapshots.model.snapshot_dto import SnapshotDto
from src.shared.models.domain import RuntimeConfig


def get_approvals_view_state() -> dict:
    items = list(list_pending_approvals())
    return {
        "items": items,
        "pending_count": len(items),
    }


@api_view(["GET"])
def api_approvals_pending(request):
    return json_ok(ApprovalDto(list_pending_approvals(), many=True).data)


@api_view(["POST"])
def api_approval_approve(request, pk: int):
    config = RuntimeConfig.get_solo()
    runtime_mode = request.data.get("runtime_mode") or config.runtime_mode
    db_name = "PostgreSQL" if runtime_mode == "docker_postgres" else "SQLite Fallback"
    approval, snapshot = resolve_approval(pk, approve=True, db_name=db_name)
    return json_ok(
        {
            "approval": ApprovalDto(approval).data,
            "snapshot": SnapshotDto(snapshot).data if snapshot else None,
            "counts": get_nav_counts(),
        }
    )


@api_view(["POST"])
def api_approval_reject(request, pk: int):
    approval, _ = resolve_approval(pk, approve=False, db_name="")
    return json_ok(
        {
            "approval": ApprovalDto(approval).data,
            "counts": get_nav_counts(),
        }
    )
