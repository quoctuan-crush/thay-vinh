import os
import sys
from pathlib import Path

import uvicorn

ROOT = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(p) for p in (ROOT/"packages"/"exam-core"/"src",
                                 ROOT/"packages"/"rl-policy"/"src",
                                 ROOT/"apps"/"scheduler-ai"/"src")]

if __name__ == "__main__":
    uvicorn.run("scheduler_ai.main:app", host=os.getenv("SOLVER_HOST", "127.0.0.1"),
                port=int(os.getenv("SOLVER_PORT", "8000")), timeout_keep_alive=15)
