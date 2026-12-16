"""Desktop lifecycle and readiness information."""
import os
import time
from typing import Annotated

from fastapi import APIRouter, Depends, Request

from ..services.rl_policy import model_status
from ..services.session import AppState

router = APIRouter(tags=["Phiên làm việc"])


def session(request: Request) -> AppState:
    return request.app.state.session


Session = Annotated[AppState, Depends(session)]


@router.post("/heartbeat")
def heartbeat(state: Session):
    state.heartbeat()
    return {"ok": True, "pid": os.getpid()}


@router.post("/window-closed")
def window_closed(state: Session):
    state.window_closed_at = time.monotonic()
    return {"ok": True}


@router.post("/shutdown")
def shutdown(state: Session):
    state.stop()
    return {"ok": True}


@router.post("/init")
def initialize(state: Session):
    state.heartbeat()
    rl = model_status()
    try:
        state.ensure_db()
    except Exception as exc:
        state.db_ready = False
        state.db_error = str(exc)
    return {
        "dbReady": state.db_ready,
        "dbError": state.db_error,
        "rlReady": bool(rl.get("ready")),
        "rlVersion": rl.get("version"),
    }
