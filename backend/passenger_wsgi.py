"""Phusion Passenger WSGI entrypoint for cPanel hosting (wraps FastAPI ASGI app)."""
from __future__ import annotations

import os
import sys
from pathlib import Path

APP_DIR = Path(__file__).resolve().parent
if str(APP_DIR) not in sys.path:
    sys.path.insert(0, str(APP_DIR))

from a2wsgi import ASGIMiddleware  # noqa: E402
from app.main import app, bootstrap  # noqa: E402

# Ensure DB tables, workspace, and ML models are initialized under Passenger
bootstrap()

application = ASGIMiddleware(app)
