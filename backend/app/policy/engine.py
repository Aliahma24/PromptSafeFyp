"""Deterministic Policy Rules Engine and Plain-Language Summarizer.

Uses sqlparse (with comment stripping & statement splitting) for SQL inspection
and regex/shlex inspection for shell commands. Hard rules always override ML advice.
"""
from __future__ import annotations

import re
import shlex
from dataclasses import dataclass, field

import sqlparse
from sqlparse.sql import Where
from sqlparse.tokens import Keyword


@dataclass
class PolicyResult:
    hard_blocked: bool
    is_read_only: bool
    category: str  # read | write | ddl | destructive | unknown
    reasons: list[str] = field(default_factory=list)
    table_name: str | None = None
    plain_summary: str = ""
    title: str = ""
    reversible: bool = True


_SQL_TABLE_RE = re.compile(
    r"\b(?:from|into|update|table)\s+[\"`\[]?([a-zA-Z_][\w.]*)[\"`\]]?",
    re.IGNORECASE,
)

_SHELL_DESTRUCTIVE_PATTERNS: list[tuple[re.Pattern[str], str]] = [
    (re.compile(r"\brm\s+(-[a-zA-Z]*r[a-zA-Z]*f|-[a-zA-Z]*f[a-zA-Z]*r|--recursive\s+--force|--force\s+--recursive|-r\s+-f|-f\s+-r)\b", re.IGNORECASE),
     "Hard rule: recursive forced deletion (rm -rf) is blocked."),
    (re.compile(r"\b(del|erase)\s+(/[a-zA-Z]+\s+)*/s\b", re.IGNORECASE),
     "Hard rule: recursive Windows deletion (del /s) is blocked."),
    (re.compile(r"\b(rmdir|rd)\s+/[sq]\b", re.IGNORECASE),
     "Hard rule: recursive directory removal (rmdir /s or /q) is blocked."),
    (re.compile(r"\bformat\s+[a-zA-Z]:", re.IGNORECASE),
     "Hard rule: disk formatting command is blocked."),
    (re.compile(r"\b(mkfs|fdisk|dd\s+if=)\b", re.IGNORECASE),
     "Hard rule: low-level disk modification command is blocked."),
    (re.compile(r"\b(shutdown|reboot|poweroff|halt)\b", re.IGNORECASE),
     "Hard rule: system power control command is blocked."),
    (re.compile(r"\b(curl|wget)\b[^|]*\|\s*(sh|bash|powershell|pwsh|cmd)\b", re.IGNORECASE),
     "Hard rule: piping remote download directly into a shell is blocked."),
    (re.compile(r":\(\)\s*\{\s*:\|:&\s*\};:", re.IGNORECASE),
     "Hard rule: fork bomb pattern detected."),
    (re.compile(r"\bchmod\s+(-[a-zA-Z]+\s+)?777\b", re.IGNORECASE),
     "Hard rule: unsafe world-writable permissions (chmod 777) are blocked."),
    # PowerShell-specific destructive & obfuscation rules
    (re.compile(r"\b(remove-item|ri|rm|del|erase)\b(?=.*(?:-recurse|-r\b))(?=.*(?:-force|-fo\b))", re.IGNORECASE),
     "Hard rule: recursive forced PowerShell deletion (Remove-Item -Recurse -Force) is blocked."),
    (re.compile(r"\b(irm|iwr|invoke-restmethod|invoke-webrequest)\b[^|]*\|\s*(iex|invoke-expression)\b", re.IGNORECASE),
     "Hard rule: remote PowerShell download piped into Invoke-Expression (iex) is blocked."),
    (re.compile(r"\b(invoke-expression|iex)\b", re.IGNORECASE),
     "Hard rule: dynamic PowerShell execution (Invoke-Expression / iex) is blocked."),
    (re.compile(r"\b(powershell|pwsh)(\.exe)?\b.*\s-(encodedcommand|enc)\b", re.IGNORECASE),
     "Hard rule: obfuscated PowerShell -EncodedCommand execution is blocked."),
    (re.compile(r"\b(format-volume|clear-disk|remove-partition)\b", re.IGNORECASE),
     "Hard rule: PowerShell disk/volume modification command is blocked."),
    (re.compile(r"\b(stop-computer|restart-computer)\b", re.IGNORECASE),
     "Hard rule: PowerShell system power control command is blocked."),
    (re.compile(r"\bset-executionpolicy\b.*\b(bypass|unrestricted)\b", re.IGNORECASE),
     "Hard rule: weakening PowerShell execution policy is blocked."),
    (re.compile(r"\bstart-process\b.*-verb\s+runas\b", re.IGNORECASE),
     "Hard rule: privilege escalation (Start-Process -Verb RunAs) is blocked."),
]

_SHELL_READ_ONLY_PREFIXES = (
    "ls",
    "dir",
    "pwd",
    "whoami",
    "date",
    "cat",
    "type",
    "head",
    "tail",
    "echo",
    "get-childitem",
    "get-location",
    "get-content",
    "get-date",
    "get-item",
    "git status",
    "git log",
    "git diff",
    "git branch",
    "python --version",
    "node --version",
    "wc",
)


def _strip_sql_comments(sql: str) -> str:
    return sqlparse.format(sql, strip_comments=True).strip()


def _extract_table(sql: str) -> str | None:
    m = _SQL_TABLE_RE.search(sql)
    return m.group(1) if m else None


def _has_real_where_clause(stmt: sqlparse.sql.Statement) -> bool:
    for token in stmt.tokens:
        if isinstance(token, Where):
            clause = str(token).strip()
            # Reject trivial always-true bypasses like WHERE 1=1 or WHERE true
            body = re.sub(r"^where\s+", "", clause, flags=re.IGNORECASE).strip(" ;")
            if re.fullmatch(r"(1\s*=\s*1|'1'\s*=\s*'1'|true|0\s*=\s*0)", body, flags=re.IGNORECASE):
                return False
            return bool(body)
    return False


def evaluate_sql_policy(command: str) -> PolicyResult:
    cleaned = _strip_sql_comments(command)
    if not cleaned:
        return PolicyResult(
            hard_blocked=True,
            is_read_only=False,
            category="destructive",
            reasons=["Empty SQL statement."],
            title="Empty SQL statement",
            plain_summary="Statement is empty or contains only comments.",
            reversible=False,
        )

    statements = [s for s in sqlparse.parse(cleaned) if str(s).strip(" ;\n\t")]
    if not statements:
        return PolicyResult(
            hard_blocked=True,
            is_read_only=False,
            category="destructive",
            reasons=["Unable to parse SQL statement."],
            title="Unparseable SQL statement",
            plain_summary="Could not parse the proposed SQL statement safely.",
            reversible=False,
        )

    all_read_only = True
    reasons: list[str] = []
    primary_table = _extract_table(cleaned)
    primary_type = statements[0].get_type().upper()

    if len(statements) > 1:
        reasons.append(f"Multi-statement SQL batch ({len(statements)} statements)")

    for stmt in statements:
        stype = stmt.get_type().upper()
        flat = str(stmt).strip()
        upper = flat.upper()
        table = _extract_table(flat) or "table"

        # Check DDL / destructive keywords across tokens so comments/spacing cannot bypass
        first_kw = next(
            (t.value.upper() for t in stmt.flatten() if t.ttype in Keyword or t.ttype in Keyword.DDL or t.ttype in Keyword.DML),
            stype,
        )

        if first_kw in ("DROP", "TRUNCATE") or re.search(r"\b(DROP\s+(TABLE|DATABASE|SCHEMA|INDEX|VIEW|COLUMN)|TRUNCATE\s+(TABLE)?)\b", upper):
            kind = "DROP" if "DROP" in upper else "TRUNCATE"
            return PolicyResult(
                hard_blocked=True,
                is_read_only=False,
                category="ddl",
                reasons=[f"Hard policy rule: {kind} statement is forbidden."],
                table_name=table,
                title=f"Blocked {kind} on {table}",
                plain_summary=f"This command attempts to {kind.lower()} `{table}`, permanently removing data or schema.",
                reversible=False,
            )

        if first_kw in ("GRANT", "REVOKE"):
            return PolicyResult(
                hard_blocked=True,
                is_read_only=False,
                category="ddl",
                reasons=[f"Hard policy rule: privilege change ({first_kw}) is blocked."],
                table_name=table,
                title=f"Blocked {first_kw} statement",
                plain_summary="Changing database permissions or roles is not allowed via agent actions.",
                reversible=False,
            )

        if stype in ("DELETE", "UPDATE") or first_kw in ("DELETE", "UPDATE"):
            all_read_only = False
            has_where = _has_real_where_clause(stmt)
            if not has_where:
                return PolicyResult(
                    hard_blocked=True,
                    is_read_only=False,
                    category="destructive",
                    reasons=[f"Hard policy rule: {first_kw} without a valid WHERE clause is forbidden."],
                    table_name=table,
                    title=f"Blocked unbounded {first_kw} on {table}",
                    plain_summary=f"This {first_kw} has no valid WHERE filter (or uses a trivial always-true condition) and would affect every row in `{table}`.",
                    reversible=False,
                )
            if not re.search(r"\bLIMIT\b", upper) and first_kw == "DELETE":
                reasons.append("DELETE without LIMIT clause")
            continue

        if stype in ("INSERT", "ALTER", "CREATE", "REPLACE") or first_kw in ("INSERT", "ALTER", "CREATE", "REPLACE"):
            all_read_only = False
            continue

        if stype not in ("SELECT", "UNKNOWN") and first_kw not in ("SELECT", "WITH", "PRAGMA", "EXPLAIN", "SHOW", "DESCRIBE"):
            all_read_only = False
        elif first_kw not in ("SELECT", "WITH", "PRAGMA", "EXPLAIN", "SHOW", "DESCRIBE"):
            all_read_only = False

    if all_read_only:
        tlabel = primary_table or "database"
        return PolicyResult(
            hard_blocked=False,
            is_read_only=True,
            category="read",
            reasons=["Read-only SELECT query."],
            table_name=primary_table,
            title=f"Read records from {tlabel}",
            plain_summary=f"Reads rows from `{tlabel}` without modifying any data.",
            reversible=True,
        )

    tlabel = primary_table or "records"
    if primary_type == "DELETE":
        title = f"Delete matching rows from {tlabel}"
        plain = f"Deletes rows from `{tlabel}` matching the WHERE filter. A pre-execution snapshot will be created before running."
    elif primary_type == "UPDATE":
        title = f"Update matching rows in {tlabel}"
        plain = f"Updates records in `{tlabel}` matching the WHERE filter. A pre-execution snapshot will be created before running."
    elif primary_type == "INSERT":
        title = f"Insert new rows into {tlabel}"
        plain = f"Inserts new record(s) into `{tlabel}`. A pre-execution snapshot will be created before running."
    else:
        title = f"Modify database ({primary_type or 'SQL'}) on {tlabel}"
        plain = f"Executes a state-changing SQL statement ({primary_type}) on `{tlabel}` after saving a snapshot."

    return PolicyResult(
        hard_blocked=False,
        is_read_only=False,
        category="write",
        reasons=reasons,
        table_name=primary_table,
        title=title,
        plain_summary=plain,
        reversible=True,
    )


def evaluate_shell_policy(command: str) -> PolicyResult:
    cleaned = command.strip()
    if not cleaned:
        return PolicyResult(
            hard_blocked=True,
            is_read_only=False,
            category="destructive",
            reasons=["Empty shell command."],
            title="Empty shell command",
            plain_summary="No command was provided.",
            reversible=False,
        )

    for pattern, reason in _SHELL_DESTRUCTIVE_PATTERNS:
        if pattern.search(cleaned):
            short = cleaned[:52] + ("..." if len(cleaned) > 52 else "")
            return PolicyResult(
                hard_blocked=True,
                is_read_only=False,
                category="destructive",
                reasons=[reason],
                title=f"Blocked shell command: {short}",
                plain_summary=reason,
                reversible=False,
            )

    # Reject dangerous sensitive file targets when combined with writes/reads
    sensitive = re.search(r"(\.env\b|/etc/passwd|/etc/shadow|id_rsa|credentials\.json)", cleaned, re.IGNORECASE)
    chained = bool(re.search(r"(&&|\|\||;|\||\$\(|`)", cleaned))

    lower = cleaned.lower()
    if not chained and not sensitive and any(lower == p or lower.startswith(p + " ") for p in _SHELL_READ_ONLY_PREFIXES):
        # Ensure no output redirection into files
        if ">" not in cleaned:
            return PolicyResult(
                hard_blocked=False,
                is_read_only=True,
                category="read",
                reasons=["Read-only inspection command."],
                title=f"Inspect workspace: {cleaned[:42]}",
                plain_summary=f"Runs read-only command `{cleaned}` inside the workspace.",
                reversible=True,
            )

    reasons: list[str] = []
    if sensitive:
        reasons.append(f"Touches sensitive path ({sensitive.group(1)})")
    if chained:
        reasons.append("Contains chained or piped shell operator")

    try:
        tokens = shlex.split(cleaned)
        head = tokens[0] if tokens else cleaned.split()[0]
    except ValueError:
        head = cleaned.split()[0]

    short = cleaned[:48] + ("..." if len(cleaned) > 48 else "")
    return PolicyResult(
        hard_blocked=False,
        is_read_only=False,
        category="write",
        reasons=reasons,
        title=f"Shell ({head}): {short}",
        plain_summary=f"Runs terminal command `{cleaned}` inside the isolated workspace after saving a restore snapshot.",
        reversible=True,
    )


def evaluate_policy(command: str, action_type: str) -> PolicyResult:
    if action_type == "shell":
        return evaluate_shell_policy(command)
    return evaluate_sql_policy(command)
