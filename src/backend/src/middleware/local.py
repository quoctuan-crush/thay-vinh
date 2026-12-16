"""Keep the API local and prevent stale assets without buffering NDJSON."""
from starlette.datastructures import Headers, MutableHeaders
from starlette.responses import JSONResponse
from starlette.types import ASGIApp, Message, Receive, Scope, Send


class LocalOnly:
    def __init__(self, app: ASGIApp):
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        headers = Headers(scope=scope)
        host = headers.get("host", "")
        origin = headers.get("origin")
        if host.partition(":")[0] not in {"127.0.0.1", "localhost"} or (
            origin and origin != f"http://{host}"
        ):
            denied = JSONResponse({"type": "error", "message": "Chỉ cho phép cửa sổ cục bộ."}, 403)
            return await denied(scope, receive, send)

        async def no_cache(message: Message):
            if message["type"] == "http.response.start":
                MutableHeaders(scope=message)["cache-control"] = "no-store"
            await send(message)

        await self.app(scope, receive, no_cache)
