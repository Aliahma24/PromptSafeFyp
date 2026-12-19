"""Runtime environment flags. Mirrors frontend/src/core/config/env.ts."""
import os

USE_MOCKS = os.environ.get("PROMPTSAFE_USE_MOCKS", "true").lower() in ("1", "true", "yes")
