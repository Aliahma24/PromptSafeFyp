"""Counts helper used by navigation & API payloads. Mirrors frontend/src/core/realtime/pollingFallback.ts."""
from src.shared.models.domain import Approval, Snapshot


def get_nav_counts() -> dict[str, int]:
    return {
        "approvals": Approval.objects.filter(status="pending").count(),
        "snapshots": Snapshot.objects.count(),
    }
