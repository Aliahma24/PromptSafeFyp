"""Pipeline progress state definitions. Mirrors frontend/src/features/home/viewmodel/usePipelineProgressViewModel.ts."""
from typing import Literal

PipelineStage = Literal["idle", "intercepted", "dry_run", "queued"]
PIPELINE_STEPS = ("1. Policy & ML", "2. Sandbox Dry-Run", "3. Decision")
