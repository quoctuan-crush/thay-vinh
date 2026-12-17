import { Controller, Post, HttpCode } from "@nestjs/common";
import { SessionService } from "../services/session.service";
@Controller("api")
export class SessionController {
  constructor(private readonly state: SessionService) {}
  @Post("heartbeat") @HttpCode(200) ping() {
    return this.state.heartbeat();
  }
  @Post("window-closed") @HttpCode(200) closed() {
    return this.state.closeWindow();
  }
  @Post("init") @HttpCode(200) init() {
    return this.state.init();
  }
  @Post("shutdown") @HttpCode(200) stop() {
    this.state.stopRequested = true;
    return { ok: true };
  }
}
