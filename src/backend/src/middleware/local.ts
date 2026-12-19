import {
  Injectable,
  NestMiddleware,
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
} from "@nestjs/common";
import type { Request, Response, NextFunction } from "express";
@Injectable()
export class LocalMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    res.set("Cache-Control", "no-store");
    const { host, origin } = req.headers;
    if (
      !host ||
      !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ||
      (origin && origin !== "http://" + host)
    ) {
      res
        .status(403)
        .json({ type: "error", message: "Chỉ cho phép cửa sổ cục bộ." });
      return;
    }
    next();
  }
}
@Catch()
export class ApiErrors implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    if (res.headersSent) {
      res.end();
      return;
    }
    const status = error instanceof HttpException ? error.getStatus() : 500;
    const detail =
      error instanceof HttpException
        ? error.getResponse()
        : "Không xử lý được yêu cầu.";
    const obj =
      typeof detail === "string"
        ? { message: detail }
        : (detail as Record<string, unknown>);
    res.status(status).json({
      ...obj,
      type: "error",
      message: Array.isArray(obj.message)
        ? obj.message.join(" · ")
        : obj.message,
    });
  }
}
