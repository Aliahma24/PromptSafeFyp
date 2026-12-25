"""Pydantic schemas aligned 1:1 with the React frontend DTO contracts."""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

AgentName = Literal["Antigravity", "Cursor", "Claude Code"]
ActionType = Literal["sql", "shell"]
RuntimeMode = Literal["docker_postgres", "local_sqlite"]
RiskLevel = Literal["Low", "Medium", "High"]
Decision = Literal["ALLOW", "REVIEW", "BLOCK"]
AuditStatus = Literal["Pending", "Blocked", "Approved", "Allowed"]


class ApprovalDto(BaseModel):
    id: int
    title: str
    agent: str
    action_type: ActionType = "sql"
    decision: Decision = "REVIEW"
    risk_level: RiskLevel
    risk_score: float = 0.5
    top_signals: list[str] = Field(default_factory=list)
    reversible: bool = True
    plain_summary: str
    dry_run_summary: str
    raw_command: str
    status: str = "pending"


class EvaluateActionRequestDto(BaseModel):
    command: str = Field(..., min_length=1, max_length=10000)
    action_type: ActionType = "sql"
    agent: str = "Antigravity"
    runtime_mode: str | None = None
    execute_if_allowed: bool = True


class EvaluateActionResponseDto(BaseModel):
    decision: Decision
    risk_level: RiskLevel
    risk_score: float
    top_signals: list[str] = Field(default_factory=list)
    reversible: bool
    reason: str
    dry_run_summary: str = ""
    execution_output: str | None = None
    snapshot_id: int | None = None
    approval: ApprovalDto | None = None


class ApprovalActionResultDto(BaseModel):
    approval: ApprovalDto
    snapshot_id: int | None = None
    execution_output: str | None = None


class SnapshotDto(BaseModel):
    id: int
    title: str
    target: str
    created_at: str
    detail: str
    restored: bool


class AuditDto(BaseModel):
    id: int
    occurred_at: str
    agent: str
    description: str
    hash_short: str
    status: AuditStatus


class VerifyChainResponseDto(BaseModel):
    state: Literal["verified", "broken"]
    rows: int
    broken_at_id: int | None = None


class RuntimeConfigDto(BaseModel):
    runtime_mode: RuntimeMode
    active_agent: str = "Antigravity"
    docker_available: bool = False


class AuthRegisterDto(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=5, max_length=200)
    password: str = Field(..., min_length=6, max_length=200)


class AuthLoginDto(BaseModel):
    email: str = Field(..., min_length=5, max_length=200)
    password: str = Field(..., min_length=1, max_length=200)


class AuthUserDto(BaseModel):
    id: int
    full_name: str
    email: str
    role: str = "Developer"
    created_at: str


class AuthResponseDto(BaseModel):
    token: str | None = None
    user: AuthUserDto | None = None
    otp_required: bool = False
    email: str | None = None
    purpose: Literal["login", "signup", "reset"] | None = None
    message: str | None = None


class AuthVerifyOtpDto(BaseModel):
    email: str = Field(..., min_length=5, max_length=200)
    purpose: Literal["login", "signup", "reset"]
    code: str = Field(..., min_length=6, max_length=6)


class AuthResendOtpDto(BaseModel):
    email: str = Field(..., min_length=5, max_length=200)
    purpose: Literal["login", "signup", "reset"]


class AuthForgotPasswordDto(BaseModel):
    email: str = Field(..., min_length=5, max_length=200)


class AuthResetPasswordDto(BaseModel):
    email: str = Field(..., min_length=5, max_length=200)
    code: str = Field(..., min_length=6, max_length=6)
    new_password: str = Field(..., min_length=6, max_length=200)
