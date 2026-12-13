import os
from secrets import compare_digest

from fastapi import APIRouter, Depends, Header, HTTPException

from exam_core import validate_snapshot
from ..application.solve_run import solve_run
from .schemas import SolveRequest, ValidateRequest
from .responses import Outcome, ValidationResult, ValidationErrorResponse


def internal_only(x_internal_token: str = Header(default="")):
    key = os.getenv("INTERNAL_TOKEN")
    if key and not compare_digest(key.encode(), x_internal_token.encode()):
        raise HTTPException(401, "Thiếu thông tin xác thực nội bộ.")


router = APIRouter(prefix="/internal/v1", dependencies=[Depends(internal_only)],
                   responses={401:{"description":"Internal token required"}, 422:{"model":ValidationErrorResponse}})


@router.post("/snapshots/validate", operation_id="validateSnapshot", response_model=ValidationResult,
             response_model_exclude_unset=True, responses={503: {"description":"Validation timeout"}})
def validate(payload: ValidateRequest):
    try:
        return validate_snapshot(payload.snapshot.model_dump(exclude_none=True))
    except TimeoutError:
        raise HTTPException(503, "Quá thời gian tiền kiểm.")


@router.post("/schedules/solve-run", operation_id="solveRun", response_model=Outcome,
             response_model_exclude_unset=True)
def run(payload: SolveRequest):
    return solve_run(payload)
