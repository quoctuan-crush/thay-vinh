import { Module } from "@nestjs/common";
import { EngineClient } from "./engine-client.service";

@Module({ providers: [EngineClient], exports: [EngineClient] })
export class EngineModule {}
