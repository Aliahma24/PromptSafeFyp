"""Backups ViewModel. Mirrors frontend/src/features/snapshots/viewmodel/useBackupsViewModel.ts."""
from rest_framework.decorators import api_view
from src.core.http.http_client import json_ok
from src.core.realtime.polling_fallback import get_nav_counts
from src.core.utils import format_timestamp
from src.features.snapshots.model.snapshot_dto import SnapshotDto
from src.features.snapshots.model.snapshot_repository import list_snapshots, restore_snapshot


def get_backups_view_state() -> dict:
    items = [
        {
            "id": s.id,
            "title": s.title,
            "target": s.target,
            "created_at": s.created_at.isoformat(),
            "timestamp": format_timestamp(s.created_at),
            "detail": s.detail,
            "restored": s.restored,
        }
        for s in list_snapshots()
    ]
    return {"items": items}


@api_view(["GET"])
def api_snapshots(request):
    return json_ok(SnapshotDto(list_snapshots(), many=True).data)


@api_view(["POST"])
def api_snapshot_restore(request, pk: int):
    snapshot = restore_snapshot(pk)
    return json_ok(
        {
            "snapshot": SnapshotDto(snapshot).data,
            "counts": get_nav_counts(),
        }
    )
