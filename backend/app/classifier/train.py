"""Training script for PromptSafe's offline SQL and Shell ML Risk Classifiers.

Run:
    python -m app.classifier.train
(from inside `PromptSafeFyp/backend/`)
"""
from __future__ import annotations

import csv
from pathlib import Path

import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import FeatureUnion, Pipeline
from sklearn.preprocessing import StandardScaler

from .features import CommandFeatureExtractor

CLASSIFIER_DIR = Path(__file__).resolve().parent
DATA_CSV = CLASSIFIER_DIR / "data" / "commands_dataset.csv"
MODELS_DIR = CLASSIFIER_DIR / "models"


def load_dataset(csv_path: Path = DATA_CSV) -> tuple[list[dict[str, str]], list[dict[str, str]]]:
    sql_rows: list[dict[str, str]] = []
    shell_rows: list[dict[str, str]] = []
    with csv_path.open("r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            cmd = (row.get("command") or "").strip()
            atype = (row.get("action_type") or "").strip().lower()
            label = (row.get("label") or "").strip().upper()
            if not cmd or label not in ("LOW", "MEDIUM", "HIGH"):
                continue
            item = {"command": cmd, "action_type": atype, "label": label}
            if atype == "shell":
                shell_rows.append(item)
            else:
                sql_rows.append(item)
    return sql_rows, shell_rows


def build_pipeline(action_type: str) -> Pipeline:
    features = FeatureUnion(
        [
            (
                "word_tfidf",
                TfidfVectorizer(
                    ngram_range=(1, 3),
                    sublinear_tf=True,
                    lowercase=True,
                    token_pattern=r"(?u)\b\w+\b|[|;&><=*'-]",
                ),
            ),
            (
                "char_tfidf",
                TfidfVectorizer(
                    analyzer="char_wb",
                    ngram_range=(3, 5),
                    sublinear_tf=True,
                    lowercase=True,
                ),
            ),
            (
                "structural",
                Pipeline(
                    [
                        ("extract", CommandFeatureExtractor(action_type=action_type)),
                        ("scale", StandardScaler()),
                    ]
                ),
            ),
        ]
    )
    return Pipeline(
        [
            ("features", features),
            ("clf", LogisticRegression(max_iter=1500, class_weight="balanced", C=2.0)),
        ]
    )


def train_and_save(csv_path: Path = DATA_CSV, models_dir: Path = MODELS_DIR) -> dict[str, int]:
    models_dir.mkdir(parents=True, exist_ok=True)
    sql_rows, shell_rows = load_dataset(csv_path)

    sql_pipe = build_pipeline("sql")
    sql_pipe.fit([r["command"] for r in sql_rows], [r["label"] for r in sql_rows])
    joblib.dump(sql_pipe, models_dir / "sql_risk_model.joblib")

    shell_pipe = build_pipeline("shell")
    shell_pipe.fit([r["command"] for r in shell_rows], [r["label"] for r in shell_rows])
    joblib.dump(shell_pipe, models_dir / "shell_risk_model.joblib")

    return {"sql_samples": len(sql_rows), "shell_samples": len(shell_rows)}


if __name__ == "__main__":
    summary = train_and_save()
    print(f"Trained & saved ML models -> {summary}")
