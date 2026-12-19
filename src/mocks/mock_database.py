"""Idempotent database seeder. Mirrors frontend/src/mocks/mockDatabase.ts."""
from datetime import datetime, timezone
from src.core.realtime import live_event_bus
from src.shared.models.domain import ActivityLog, Approval, RuntimeConfig, Snapshot


def add_activity(agent: str, description: str, status: str, occurred_at=None) -> ActivityLog:
    entry = ActivityLog.append(
        agent=agent,
        description=description,
        status=status,
        occurred_at=occurred_at,
    )
    live_event_bus.publish("audit.appended")
    return entry


def ensure_seeded() -> bool:
    """Seed initial PromptSafe records if database is empty."""
    RuntimeConfig.get_solo()
    if Approval.objects.exists() or Snapshot.objects.exists() or ActivityLog.objects.exists():
        return False

    Approval.objects.create(
        id=101,
        title="Clean up 142 inactive user accounts",
        agent="Cursor",
        action_type="sql",
        decision="REVIEW",
        risk_level="High",
        risk_score=0.84,
        top_signals=["bulk DELETE statement", "missing LIMIT clause", "affects >100 rows"],
        reversible=True,
        plain_summary="Deletes 142 user rows that have not logged in for over 365 days.",
        dry_run_summary="142 rows affected | Automatic pre-run snapshot ready",
        raw_command=(
            "DELETE FROM users\n"
            "WHERE active = false\n"
            "  AND last_login_at < NOW() - INTERVAL '365 days';"
        ),
        status="pending",
        created_at=datetime(2026, 12, 15, 11, 35, 0, tzinfo=timezone.utc),
    )
    Approval.objects.create(
        id=102,
        title="Update tax rate on 38 draft orders",
        agent="Antigravity",
        action_type="sql",
        decision="REVIEW",
        risk_level="Medium",
        risk_score=0.56,
        top_signals=["state-modifying UPDATE", "filtered with WHERE"],
        reversible=True,
        plain_summary="Updates regional tax rate from 7.5% to 8.0% on 38 draft orders.",
        dry_run_summary="38 rows affected | Automatic pre-run snapshot ready",
        raw_command=(
            "UPDATE orders\n"
            "SET tax_rate = 0.080\n"
            "WHERE status = 'draft' AND region = 'WEST';"
        ),
        status="pending",
        created_at=datetime(2026, 12, 15, 11, 30, 0, tzinfo=timezone.utc),
    )

    Snapshot.objects.create(
        id=201,
        title="Users Table Snapshot",
        target="PostgreSQL | public.users",
        created_at=datetime(2026, 12, 15, 11, 10, 0, tzinfo=timezone.utc),
        detail="Saved automatically before archiving 24 inactive trial accounts",
        restored=False,
    )
    Snapshot.objects.create(
        id=202,
        title="Product Pricing Snapshot",
        target="PostgreSQL | public.products",
        created_at=datetime(2026, 12, 15, 9, 30, 0, tzinfo=timezone.utc),
        detail="Saved automatically before updating prices on 19 catalog items",
        restored=False,
    )

    seed_activities = [
        (
            "Antigravity",
            "Verified read-only schema query on staging database",
            "Allowed",
            datetime(2026, 12, 15, 10, 45, 0, tzinfo=timezone.utc),
        ),
        (
            "Cursor",
            "Archived 24 inactive trial accounts with pre-run snapshot",
            "Approved",
            datetime(2026, 12, 15, 11, 10, 0, tzinfo=timezone.utc),
        ),
        (
            "Claude Code",
            "Blocked DELETE without WHERE on payments table",
            "Blocked",
            datetime(2026, 12, 15, 11, 18, 0, tzinfo=timezone.utc),
        ),
        (
            "Cursor",
            "Proposed cleaning up 142 inactive user accounts (Awaiting review)",
            "Pending",
            datetime(2026, 12, 15, 11, 35, 0, tzinfo=timezone.utc),
        ),
    ]
    for agent, description, status, occurred_at in seed_activities:
        add_activity(agent=agent, description=description, status=status, occurred_at=occurred_at)

    return True
