"""Project paths and limits for standalone and NestJS-managed workers."""
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def solver_threads() -> int:
    # NestJS validates config.yaml and forwards only the worker setting.
    count = int(os.environ.get("EXAMDESK_SOLVER_THREADS", "2"))
    if not 1 <= count <= 8:
        raise ValueError("EXAMDESK_SOLVER_THREADS must be between 1 and 8")
    return count
