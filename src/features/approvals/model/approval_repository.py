"""Approval repository. Mirrors frontend/src/features/approvals/model/approval.repository.ts."""
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from src.core.realtime import live_event_bus
from src.mocks.mock_database import add_activity
from src.shared.models.domain import Approval, Snapshot


def list_pending_approvals():
    return Approval.objects.filter(status="pending").order_by("-created_at", "-id")


@transaction.atomic
def resolve_approval(pk: int, approve: bool, db_name: str) -> tuple[Approval, Snapshot | None]:
    approval = get_object_or_404(Approval, pk=pk, status="pending")
    approval.status = "approved" if approve else "rejected"
    approval.resolved_at = timezone.now()
    approval.save(update_fields=["status", "resolved_at"])

    snapshot = None
    if approve:
        snapshot = Snapshot.objects.create(
            title=approval.title,
            target=f"{db_name} | {approval.agent}",
            created_at=timezone.now(),
            detail=f"Pre-execution snapshot saved for: {approval.plain_summary}",
            restored=False,
            source_approval=approval,
        )
        live_event_bus.publish("snapshot.created")
        add_activity(approval.agent, f"Approved & executed: {approval.title}", "Approved")
    else:
        add_activity(approval.agent, f"Rejected action: {approval.title}", "Blocked")

    live_event_bus.publish("approval.resolved")
    return approval, snapshot
