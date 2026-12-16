"""Stream progress, cancel the active worker and export a selected schedule."""
import time

from fastapi import APIRouter, HTTPException
from fastapi.responses import Response, StreamingResponse
from starlette.background import BackgroundTask

from ..dto.requests import ExportRequest, SolveRequest
from ..services.export import build_schedule_csv
from ..services.scheduling import stream_solve_events
from .session import Session

router = APIRouter(tags=["Xếp lịch"])


@router.post("/solve/stream", response_class=StreamingResponse,
             responses={200: {"content": {"application/x-ndjson": {}}}})
def solve(body: SolveRequest, state: Session):
    events = stream_solve_events(body.model_dump(), state)
    return StreamingResponse(events, media_type="application/x-ndjson", background=BackgroundTask(events.close))


@router.post("/solve/cancel")
def cancel(state: Session):
    state.cancel()
    return {"ok": True}


@router.post("/export/csv", response_class=Response, responses={200: {"content": {"text/csv": {}}}})
def export_csv(body: ExportRequest):
    if body.run.get("status") != "SUCCEEDED" or not body.run.get("schedule"):
        raise HTTPException(400, "Chưa có lịch hợp lệ để xuất tệp CSV.")
    try:
        content = build_schedule_csv(body.catalog, body.run, body.byRoom)
    except (KeyError, TypeError, AttributeError, ValueError) as exc:
        raise HTTPException(400, "Dữ liệu lịch thi không đầy đủ.") from exc
    prefix = "Lich-theo-phong" if body.byRoom else "Lich-theo-mon"
    filename = f"{prefix}-{time.strftime('%Y%m%d-%H%M%S')}.csv"
    return Response(content, media_type="text/csv", headers={"Content-Disposition": f'attachment; filename="{filename}"'})
