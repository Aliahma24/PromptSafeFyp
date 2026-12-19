"""Snapshot repository. Mirrors frontend/src/features/snapshots/model/snapshot.repository.ts."""
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from src.core.realtime import live_event_bus
from src.mocks.mock_database import add_activity
from src.shared.models.domain import Snapshot


def list_snapshots():
    return Snapshot.objects.all().order_by("-created_at", "-id")


@transaction.atomic
def restore_snapshot(pk: int) -> Snapshot:
    snapshot = get_object_or_404(Snapshot, pk=pk)
    if not snapshot.restored:
        snapshot.restored = True
        snapshot.restored_at = timezone.now()
        snapshot.save(update_fields=["restored", "restored_at"])
        add_activity("PromptSafe", f'1-Click Rollback completed for "{snapshot.title}"', "Allowed")
        live_event_bus.publish("snapshot.restored")
    return snapshot
