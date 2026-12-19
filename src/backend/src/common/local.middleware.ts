import { Injectable, NestMiddleware } from "@nestjs/common";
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
