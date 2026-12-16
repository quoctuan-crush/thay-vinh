"""Read, delete or retry saving a batch in the existing history store."""
from fastapi import APIRouter, HTTPException

from ..dto.requests import RetrySaveRequest
from ..services.session import AppState
from .session import Session

router = APIRouter(tags=["Lịch sử"])


def _query(state: AppState, payload: dict, status: int = 503):
    try:
        return state.data(payload)
    except Exception as exc:
        raise HTTPException(status, str(exc)) from exc


@router.get("/history")
def history(state: Session):
    return _query(state, {"action": "history"})


@router.get("/history/{record_id}")
def load(record_id: str, state: Session):
    return _query(state, {"action": "load", "id": record_id}, 404)


@router.delete("/history/{record_id}")
def delete(record_id: str, state: Session):
    _query(state, {"action": "delete", "id": record_id}, 400)
    return {"ok": True}


@router.post("/storage/retry-save")
def retry_save(body: RetrySaveRequest, state: Session):
    _query(state, body.model_dump())
    return {"saved": True}
