import { Module } from "@nestjs/common";
import { MongoStore } from "./mongo.service";

@Module({ providers: [MongoStore], exports: [MongoStore] })
export class DatabaseModule {}
