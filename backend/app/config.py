"""Central configuration for the PromptSafe FastAPI backend."""
from __future__ import annotations

import os
import shutil
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = BACKEND_DIR.parent
DATA_DIR = BACKEND_DIR / "data"
SNAPSHOT_DIR = DATA_DIR / "snapshots"
WORKSPACE_DIR = DATA_DIR / "sandbox_workspace"
MODELS_DIR = Path(__file__).resolve().parent / "classifier" / "models"

load_dotenv(BACKEND_DIR / ".env")

for _d in (DATA_DIR, SNAPSHOT_DIR, WORKSPACE_DIR, MODELS_DIR):
    _d.mkdir(parents=True, exist_ok=True)


class Settings:
    def __init__(self) -> None:
        self.app_name: str = "PromptSafe Safety Engine"
        self.version: str = "1.0.0"
        self.state_db_path: Path = Path(
            os.getenv("PROMPTSAFE_STATE_DB", str(DATA_DIR / "promptsafe_state.db"))
        )
        self.target_db_path: Path = Path(
            os.getenv("PROMPTSAFE_TARGET_DB", str(DATA_DIR / "target_app.db"))
        )
        self.snapshot_dir: Path = Path(
            os.getenv("PROMPTSAFE_SNAPSHOT_DIR", str(SNAPSHOT_DIR))
        )
        self.workspace_dir: Path = Path(
            os.getenv("PROMPTSAFE_WORKSPACE_DIR", str(WORKSPACE_DIR))
        )
        self.default_runtime_mode: str = os.getenv(
            "PROMPTSAFE_RUNTIME_MODE", "local_sqlite"
        )
        self.postgres_dsn: str | None = os.getenv("PROMPTSAFE_POSTGRES_DSN") or None
        self.postgres_container: str = os.getenv("PROMPTSAFE_POSTGRES_CONTAINER", "promptsafe-postgres")
        self.postgres_user: str = os.getenv("PROMPTSAFE_POSTGRES_USER", "promptsafe")
        self.postgres_db: str = os.getenv("PROMPTSAFE_POSTGRES_DB", "promptsafe_target")
        self.docker_image: str = os.getenv("PROMPTSAFE_DOCKER_IMAGE", "postgres:16-alpine")
        self.review_timeout_sec: int = int(
            os.getenv("PROMPTSAFE_REVIEW_TIMEOUT_SEC", "120")
        )
        raw_origins = os.getenv(
            "PROMPTSAFE_CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,https://prompt-safe-fyp.vercel.app",
        )
        self.cors_origins: list[str] = [
            o.strip() for o in raw_origins.split(",") if o.strip()
        ]
        # Advisory ML thresholds (high-recall tuned for safety)
        self.ml_medium_threshold: float = float(
            os.getenv("PROMPTSAFE_ML_MEDIUM_THRESHOLD", "0.35")
        )
        self.ml_high_threshold: float = float(
            os.getenv("PROMPTSAFE_ML_HIGH_THRESHOLD", "0.75")
        )

    @property
    def docker_available(self) -> bool:
        return shutil.which("docker") is not None


settings = Settings()
