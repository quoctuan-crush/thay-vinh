import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from "@nestjs/common";
import type { Response } from "express";
import { randomUUID } from "node:crypto";

@Injectable()
export class ResponsePolicy implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    const res = context.switchToHttp().getResponse<Response>();
    res.set("X-Request-Id", randomUUID());
    res.set("X-Content-Type-Options", "nosniff");
    return next.handle();
  }
}
