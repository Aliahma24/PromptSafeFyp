"""Runtime ML Risk Classifier Wrapper (100% offline, zero external APIs)."""
from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path

import joblib

from ..config import settings
from .features import explain_signals


@dataclass
class RiskPrediction:
    risk_level: str  # "Low" | "Medium" | "High"
    risk_score: float  # 0.0 to 1.0
    top_signals: list[str] = field(default_factory=list)
    model_source: str = "sklearn_joblib"


_RISK_WEIGHT = {"LOW": 0.08, "MEDIUM": 0.55, "HIGH": 0.94}


class RiskPredictor:
    def __init__(self, models_dir: Path | None = None) -> None:
        self.models_dir = models_dir or (Path(__file__).resolve().parent / "models")
        self._sql_model = None
        self._shell_model = None
        self.load_models()

    def load_models(self) -> None:
        sql_path = self.models_dir / "sql_risk_model.joblib"
        shell_path = self.models_dir / "shell_risk_model.joblib"
        if sql_path.exists():
            self._sql_model = joblib.load(sql_path)
        if shell_path.exists():
            self._shell_model = joblib.load(shell_path)

    def predict(self, command: str, action_type: str = "sql") -> RiskPrediction:
        signals = explain_signals(command, action_type)
        model = self._shell_model if action_type == "shell" else self._sql_model

        if model is None:
            # Safe fallback heuristic if .joblib artifacts haven't been trained yet
            low_fallback = any("read-only" in s.lower() or "standard" in s.lower() for s in signals)
            score = 0.12 if low_fallback else 0.62
            level = "Low" if score < settings.ml_medium_threshold else "Medium"
            return RiskPrediction(
                risk_level=level,
                risk_score=round(score, 2),
                top_signals=signals,
                model_source="heuristic_fallback",
            )

        probs = model.predict_proba([command])[0]
        classes = [str(c).upper() for c in model.classes_]
        weighted = sum(float(p) * _RISK_WEIGHT.get(c, 0.5) for p, c in zip(probs, classes))
        # High-recall bias: if HIGH probability itself exceeds 0.35, boost score conservatively
        if "HIGH" in classes:
            p_high = float(probs[classes.index("HIGH")])
            weighted = max(weighted, p_high * 0.96)
        score = round(min(0.99, max(0.02, weighted)), 2)

        if score >= settings.ml_high_threshold:
            level = "High"
        elif score >= settings.ml_medium_threshold:
            level = "Medium"
        else:
            level = "Low"

        return RiskPrediction(
            risk_level=level,
            risk_score=score,
            top_signals=signals,
            model_source="sklearn_joblib",
        )


predictor = RiskPredictor()
