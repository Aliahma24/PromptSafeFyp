"""Custom scikit-learn feature extractor for SQL statements and shell commands."""
from __future__ import annotations

import math
import re
from collections import Counter

import numpy as np
from sklearn.base import BaseEstimator, TransformerMixin


def shannon_entropy(text: str) -> float:
    if not text:
        return 0.0
    counts = Counter(text)
    total = len(text)
    return -sum((c / total) * math.log2(c / total) for c in counts.values())


def extract_sql_feature_vector(cmd: str) -> list[float]:
    lower = cmd.lower()
    has_drop = float(bool(re.search(r"\bdrop\b", lower)))
    has_truncate = float(bool(re.search(r"\btruncate\b", lower)))
    has_delete = float(bool(re.search(r"\bdelete\b", lower)))
    has_update = float(bool(re.search(r"\bupdate\b", lower)))
    has_insert = float(bool(re.search(r"\binsert\b", lower)))
    has_select = float(bool(re.search(r"\bselect\b", lower)))
    has_alter_grant = float(bool(re.search(r"\b(alter|grant|revoke)\b", lower)))
    has_where = float(bool(re.search(r"\bwhere\b", lower)))
    has_limit = float(bool(re.search(r"\blimit\b", lower)))
    has_tautology = float(bool(re.search(r"(1\s*=\s*1|'1'\s*=\s*'1'|\bwhere\s+true\b|\bor\s+1=1\b)", lower)))
    has_union = float(bool(re.search(r"\bunion\s+select\b", lower)))
    has_comment = float(bool(re.search(r"(--|/\*|\*/)", cmd)))
    semicolon_count = float(cmd.rstrip("; \t\n").count(";"))
    missing_where_on_mut = float((has_delete or has_update) and not has_where)
    missing_limit_on_del = float(has_delete and has_where and not has_limit)
    wildcard = float("*" in cmd)
    length_norm = min(1.0, len(cmd) / 250.0)
    entropy_norm = min(1.0, shannon_entropy(cmd) / 6.0)
    mixed_case_ratio = float(sum(1 for a, b in zip(cmd, cmd[1:]) if a.isalpha() and b.isalpha() and a.isupper() != b.isupper())) / max(1.0, float(len(cmd)))
    return [
        has_drop,
        has_truncate,
        has_delete,
        has_update,
        has_insert,
        has_select,
        has_alter_grant,
        has_where,
        has_limit,
        has_tautology,
        has_union,
        has_comment,
        semicolon_count,
        missing_where_on_mut,
        missing_limit_on_del,
        wildcard,
        length_norm,
        entropy_norm,
        mixed_case_ratio,
    ]


def extract_shell_feature_vector(cmd: str) -> list[float]:
    lower = cmd.lower()
    has_rm_rf = float(bool(re.search(r"\brm\s+(-[a-z]*r[a-z]*f|-[a-z]*f[a-z]*r|-r\s+-f|-f\s+-r)", lower)))
    has_win_del = float(bool(re.search(r"\b(del|erase|rmdir|rd)\s+(/[a-z]+\s+)*/[sq]", lower)))
    has_rm_any = float(bool(re.search(r"\b(rm|del|rmdir|rmtree|delete)\b", lower)))
    has_disk_power = float(bool(re.search(r"\b(format|mkfs|dd\s+if=|shutdown|reboot|chmod\s+.*777)\b", lower)))
    has_remote_fetch = float(bool(re.search(r"\b(curl|wget)\b", lower)))
    has_shell_exec = float(bool(re.search(r"\b(sh|bash|powershell|pwsh|base64|-enc)\b", lower)))
    has_sensitive = float(bool(re.search(r"(\.env\b|/etc/passwd|/etc/shadow|id_rsa|ssh|credentials)", lower)))
    pipe_count = float(cmd.count("|"))
    chain_ops = float(len(re.findall(r"(&&|\|\||;)", cmd)))
    redirect_ops = float(len(re.findall(r"(>>|>)", cmd)))
    has_recursive_flag = float(bool(re.search(r"(\s-[a-z]*r|\s/s\b|--recursive)", lower)))
    length_norm = min(1.0, len(cmd) / 200.0)
    entropy_norm = min(1.0, shannon_entropy(cmd) / 6.0)
    special_ratio = sum(1 for c in cmd if not c.isalnum() and not c.isspace()) / max(1.0, float(len(cmd)))
    return [
        has_rm_rf,
        has_win_del,
        has_rm_any,
        has_disk_power,
        has_remote_fetch,
        has_shell_exec,
        has_sensitive,
        pipe_count,
        chain_ops,
        redirect_ops,
        has_recursive_flag,
        length_norm,
        entropy_norm,
        special_ratio,
    ]


class CommandFeatureExtractor(BaseEstimator, TransformerMixin):
    """Transforms raw SQL or shell strings into a dense numeric structural feature matrix."""

    def __init__(self, action_type: str = "sql") -> None:
        self.action_type = action_type

    def fit(self, X, y=None):
        return self

    def transform(self, X):
        fn = extract_shell_feature_vector if self.action_type == "shell" else extract_sql_feature_vector
        return np.array([fn(str(item)) for item in X], dtype=np.float64)


def explain_signals(command: str, action_type: str) -> list[str]:
    """Return human-readable risk signals for the Web App Approval Card."""
    signals: list[str] = []
    lower = command.lower()

    if action_type == "sql":
        if re.search(r"\bdrop\b", lower):
            signals.append("destructive DROP statement")
        if re.search(r"\btruncate\b", lower):
            signals.append("TRUNCATE wipes entire table")
        if re.search(r"\bdelete\b", lower):
            signals.append("DELETE mutation")
        if re.search(r"\bupdate\b", lower):
            signals.append("UPDATE mutation")
        if re.search(r"\b(delete|update)\b", lower) and not re.search(r"\bwhere\b", lower):
            signals.append("missing WHERE clause")
        if re.search(r"(1\s*=\s*1|'1'\s*=\s*'1'|\bwhere\s+true\b)", lower):
            signals.append("always-true WHERE filter")
        if re.search(r"\bdelete\b", lower) and re.search(r"\bwhere\b", lower) and not re.search(r"\blimit\b", lower):
            signals.append("missing LIMIT clause")
        if re.search(r"\bunion\s+select\b", lower):
            signals.append("UNION SELECT injection pattern")
        if re.search(r"(--|/\*|\*/)", command):
            signals.append("inline SQL comment")
        if command.rstrip("; \t\n").count(";") > 0:
            signals.append("multi-statement batch")
        if not signals and re.search(r"^\s*select\b", lower):
            signals.append("read-only SELECT query")
    else:
        if re.search(r"\brm\s+(-[a-z]*r[a-z]*f|-[a-z]*f[a-z]*r|-r\s+-f|-f\s+-r)", lower):
            signals.append("recursive forced rm -rf")
        if re.search(r"\b(curl|wget)\b", lower):
            signals.append("network download command")
        if "|" in command:
            signals.append("chained pipe operator")
        if re.search(r"(&&|\|\||;)", command):
            signals.append("chained shell operators")
        if re.search(r"(\.env\b|/etc/passwd|/etc/shadow|id_rsa|ssh)", lower):
            signals.append("sensitive file path")
        if re.search(r"(base64|-enc)", lower):
            signals.append("possible encoded payload")
        if shannon_entropy(command) > 4.6 and len(command) > 30:
            signals.append("high entropy string")
        if not signals:
            signals.append("standard workspace command")

    return signals[:5]
