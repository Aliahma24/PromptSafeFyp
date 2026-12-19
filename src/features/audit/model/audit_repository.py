"""Audit repository. Mirrors frontend/src/features/audit/model/audit.repository.ts."""
from src.shared.models.domain import ActivityLog


def list_activities():
    return ActivityLog.objects.all().order_by("-occurred_at", "-id")


def verify_audit_chain() -> dict:
    state, rows = ActivityLog.verify_chain()
    return {"state": state, "rows": rows}
