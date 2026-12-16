"""Import CSV or DIMACS and report invalid cells to the editor."""
from fastapi import APIRouter
from fastapi.responses import JSONResponse

from ..dto.requests import ParseRequest, ValidateRequest
from ..services import intake
from ..services.sample import build_sample_dataset

router = APIRouter(tags=["Dữ liệu đầu vào"])


@router.get("/sample")
def sample():
    return build_sample_dataset()


def _process(action: str, body: ParseRequest | ValidateRequest):
    try:
        result = intake.handle({"action": action, **body.model_dump()})
    except intake.DataError as exc:
        result = exc.details
    except (KeyError, TypeError, ValueError, AttributeError) as exc:
        result = {"type": "error", "source": "CSV" if action == "parse" else "grid",
                  "line": 1, "field": "", "message": str(exc)}
    return JSONResponse(result, status_code=400 if result.get("type") == "error" else 200)


@router.post("/intake/parse")
def parse(body: ParseRequest):
    return _process("parse", body)


@router.post("/intake/validate")
def validate(body: ValidateRequest):
    return _process("validate", body)
