import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
} from "@nestjs/common";
import type { Response } from "express";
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
