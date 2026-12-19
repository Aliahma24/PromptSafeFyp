"""Shared MVVM domain types and Django ORM models.

Mirrors frontend/src/shared/models/domain.ts.
"""
import hashlib
from typing import Literal
from django.db import models
from django.utils import timezone

AgentName = Literal["Cursor", "Antigravity", "Claude Code"]
ActionType = Literal["sql", "shell"]
RuntimeMode = Literal["docker_postgres", "local_sqlite"]
RiskLevel = Literal["Low", "Medium", "High"]
Decision = Literal["ALLOW", "REVIEW", "BLOCK"]
AuditStatus = Literal["Pending", "Blocked", "Approved", "Allowed"]

VALID_AGENTS = ("Antigravity", "Cursor", "Claude Code")
VALID_ACTION_TYPES = ("sql", "shell")
VALID_RUNTIMES = ("docker_postgres", "local_sqlite")


class RuntimeConfig(models.Model):
    """Singleton configuration storing active sandbox runtime mode & source agent."""

    RUNTIME_CHOICES = [
        ("docker_postgres", "Docker + PostgreSQL"),
        ("local_sqlite", "Local SQLite"),
    ]

    key = models.CharField(max_length=64, unique=True, default="default")
    runtime_mode = models.CharField(max_length=32, choices=RUNTIME_CHOICES, default="docker_postgres")
    active_agent = models.CharField(max_length=32, default="Cursor")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        app_label = "src"
        verbose_name = "Runtime Configuration"
        verbose_name_plural = "Runtime Configurations"

    def __str__(self) -> str:
        return f"{self.key}: {self.runtime_mode}"

    @classmethod
    def get_solo(cls) -> "RuntimeConfig":
        obj, _ = cls.objects.get_or_create(key="default")
        return obj


class Approval(models.Model):
    """Intercepted SQL or shell action awaiting human review."""

    AGENT_CHOICES = [(a, a) for a in ("Cursor", "Antigravity", "Claude Code")]
    ACTION_TYPE_CHOICES = [("sql", "SQL"), ("shell", "Shell")]
    DECISION_CHOICES = [("ALLOW", "ALLOW"), ("REVIEW", "REVIEW"), ("BLOCK", "BLOCK")]
    RISK_CHOICES = [("Low", "Low"), ("Medium", "Medium"), ("High", "High")]
    STATUS_CHOICES = [("pending", "Pending"), ("approved", "Approved"), ("rejected", "Rejected")]

    title = models.CharField(max_length=255)
    agent = models.CharField(max_length=32, choices=AGENT_CHOICES, default="Cursor")
    action_type = models.CharField(max_length=16, choices=ACTION_TYPE_CHOICES, default="sql")
    decision = models.CharField(max_length=16, choices=DECISION_CHOICES, default="REVIEW")
    risk_level = models.CharField(max_length=16, choices=RISK_CHOICES, default="Medium")
    risk_score = models.FloatField(default=0.5)
    top_signals = models.JSONField(default=list, blank=True)
    reversible = models.BooleanField(default=True)
    plain_summary = models.TextField()
    dry_run_summary = models.CharField(max_length=255)
    raw_command = models.TextField()
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default="pending")
    created_at = models.DateTimeField(default=timezone.now)
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        app_label = "src"
        ordering = ["-created_at", "-id"]

    def __str__(self) -> str:
        return f"[{self.risk_level}] {self.title} ({self.agent})"


class Snapshot(models.Model):
    """Automatic pre-execution backup snapshot supporting 1-click rollback."""

    title = models.CharField(max_length=255)
    target = models.CharField(max_length=255)
    created_at = models.DateTimeField(default=timezone.now)
    detail = models.TextField()
    restored = models.BooleanField(default=False)
    restored_at = models.DateTimeField(null=True, blank=True)
    source_approval = models.ForeignKey(
        Approval,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="snapshots",
    )

    class Meta:
        app_label = "src"
        ordering = ["-created_at", "-id"]

    def __str__(self) -> str:
        return f"{self.title} ({'Restored' if self.restored else 'Ready'})"


class ActivityLog(models.Model):
    """Tamper-evident SHA-256 hash-chained audit trail record."""

    STATUS_CHOICES = [
        ("Pending", "Pending"),
        ("Blocked", "Blocked"),
        ("Approved", "Approved"),
        ("Allowed", "Allowed"),
    ]

    occurred_at = models.DateTimeField(default=timezone.now)
    agent = models.CharField(max_length=32)
    description = models.TextField()
    status = models.CharField(max_length=16, choices=STATUS_CHOICES)
    prev_hash = models.CharField(max_length=64, blank=True, default="0" * 64)
    hash_full = models.CharField(max_length=64, blank=True, default="")
    hash_short = models.CharField(max_length=32, blank=True, default="")

    class Meta:
        app_label = "src"
        ordering = ["-occurred_at", "-id"]

    def __str__(self) -> str:
        return f"[{self.status}] {self.agent}: {self.description[:50]}"

    def compute_hash(self) -> str:
        payload = "|".join(
            [
                self.prev_hash or ("0" * 64),
                self.occurred_at.isoformat(),
                self.agent,
                self.description,
                self.status,
            ]
        )
        return hashlib.sha256(payload.encode("utf-8")).hexdigest()

    @classmethod
    def append(cls, agent: str, description: str, status: str, occurred_at=None) -> "ActivityLog":
        last = cls.objects.order_by("id").last()
        prev_hash = last.hash_full if last and last.hash_full else ("0" * 64)
        ts = occurred_at or timezone.now()
        entry = cls(
            occurred_at=ts,
            agent=agent,
            description=description,
            status=status,
            prev_hash=prev_hash,
        )
        digest = entry.compute_hash()
        entry.hash_full = digest
        entry.hash_short = f"{digest[:8]}...{digest[-4:]}"
        entry.save()
        return entry

    @classmethod
    def verify_chain(cls) -> tuple[str, int]:
        rows = list(cls.objects.order_by("id"))
        expected_prev = "0" * 64
        for row in rows:
            if row.prev_hash != expected_prev:
                return ("broken", len(rows))
            if row.hash_full != row.compute_hash():
                return ("broken", len(rows))
            expected_prev = row.hash_full
        return ("verified", len(rows))
