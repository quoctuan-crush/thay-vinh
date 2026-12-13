from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from exam_core import ALGORITHMS
from rl_policy import model_status
from .api.routes import router
from .api.responses import HealthResponse


app = FastAPI(title="ExamDesk · Dịch vụ xếp lịch", version="1.0.0", docs_url=None, redoc_url=None,
              telemetry={"tracing":False, "metrics":False, "logs":False})
app.include_router(router)


@app.exception_handler(RequestValidationError)
async def bad_request(request, exc):
    # Không trả lại danh sách đăng ký hoặc thông tin sinh viên trong phản hồi lỗi.
    fields = [{"path": list(e["loc"]), "code": e["type"]} for e in exc.errors()[:25]]
    return JSONResponse(status_code=422, content={"code": "VALIDATION_ERROR", "details": fields})


@app.get("/health", operation_id="health", response_model=HealthResponse,response_model_exclude_unset=True)
def health():
    return {"ok": True, "model": model_status(), "algorithms": ALGORITHMS}
