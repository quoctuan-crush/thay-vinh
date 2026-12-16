"""FastAPI application and local-only Uvicorn entry point."""
import argparse
import asyncio
from contextlib import asynccontextmanager, suppress
from time import monotonic

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
import uvicorn

from config.settings import FRONTEND, SETTINGS, load_environment
from ..src.api import history, intake, scheduling, session
from ..src.middleware.local import LocalOnly
from ..src.services.session import AppState


async def watch(state: AppState, server: uvicorn.Server):
    boot = monotonic()
    while not state.stop_requested.is_set():
        await asyncio.sleep(0.25)
        if not state.auto_exit:
            continue
        now = monotonic()
        closed = state.window_closed_at is not None and now - state.window_closed_at > SETTINGS.close_delay_seconds
        idle = state.client_seen and now - state.last_heartbeat > SETTINGS.idle_seconds and state.active_proc is None
        if closed or idle or (not state.client_seen and now - boot > 90):
            state.stop()
    server.should_exit = True


@asynccontextmanager
async def lifespan(application: FastAPI):
    state = application.state.session = AppState()
    server = getattr(application.state, "server", None)
    watchdog = asyncio.create_task(watch(state, server)) if server else None
    try:
        yield
    finally:
        if watchdog:
            watchdog.cancel()
            with suppress(asyncio.CancelledError):
                await watchdog
        await asyncio.to_thread(state.close)


def create_app() -> FastAPI:
    app = FastAPI(
        title="ExamDesk", lifespan=lifespan, redoc_url=None,
        telemetry={"tracing": False, "metrics": False, "logs": False},
    )
    app.add_middleware(LocalOnly)
    for routes in (session, intake, scheduling, history):
        app.include_router(routes.router, prefix="/api")

    @app.exception_handler(RequestValidationError)
    async def invalid_body(request: Request, error: RequestValidationError):
        field = ".".join(map(str, error.errors()[0]["loc"][1:]))
        message = f"Dữ liệu không hợp lệ ở trường {field}." if field else "Cần một đối tượng JSON hợp lệ."
        return JSONResponse({"type": "error", "message": message}, status_code=400)

    @app.exception_handler(HTTPException)
    async def api_error(request: Request, error: HTTPException):
        return JSONResponse({"type": "error", "message": error.detail}, status_code=error.status_code)

    @app.get("/", include_in_schema=False)
    def index(state: session.Session):
        state.heartbeat()
        return FileResponse(FRONTEND / "index.html")

    @app.get("/favicon.ico", include_in_schema=False)
    def favicon():
        return FileResponse(FRONTEND / "assets" / "ExamDesk.ico")

    app.mount("/static", StaticFiles(directory=FRONTEND / "src"), name="static")
    app.mount("/assets", StaticFiles(directory=FRONTEND / "assets"), name="assets")
    return app


def make_server(port: int) -> uvicorn.Server:
    app = create_app()
    server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=port, proxy_headers=False,
                                          access_log=False, log_level="warning"))
    app.state.server = server
    return server


if __name__ == "__main__":
    load_environment()
    parser = argparse.ArgumentParser(description="ExamDesk FastAPI")
    parser.add_argument("--port", type=int, default=SETTINGS.port)
    make_server(parser.parse_args().port).run()
