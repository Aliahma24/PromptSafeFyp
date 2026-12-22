"""Evaluation script reporting stratified Precision, Recall, F1, Confusion Matrix, and Latency."""
from __future__ import annotations

import time

from sklearn.metrics import classification_report, confusion_matrix
from sklearn.model_selection import StratifiedKFold, cross_val_predict

from .train import build_pipeline, load_dataset


def evaluate_group(name: str, rows: list[dict[str, str]]) -> None:
    X = [r["command"] for r in rows]
    y = [r["label"] for r in rows]
    labels = ["LOW", "MEDIUM", "HIGH"]
    pipe = build_pipeline(name)

    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    y_pred = cross_val_predict(pipe, X, y, cv=skf)

    print(f"\n=== {name.upper()} CLASSIFIER (5-fold CV, n={len(rows)}) ===")
    print(classification_report(y, y_pred, labels=labels, digits=3))
    print("Confusion Matrix (rows=true, cols=pred [LOW, MEDIUM, HIGH]):")
    print(confusion_matrix(y, y_pred, labels=labels))

    pipe.fit(X, y)
    t0 = time.perf_counter()
    for cmd in X[:20]:
        pipe.predict_proba([cmd])
    avg_ms = ((time.perf_counter() - t0) / min(20, len(X))) * 1000.0
    print(f"Avg inference latency: {avg_ms:.2f} ms / command")


if __name__ == "__main__":
    sql_rows, shell_rows = load_dataset()
    evaluate_group("sql", sql_rows)
    evaluate_group("shell", shell_rows)
