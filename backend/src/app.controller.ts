import { Controller, Get } from "@nestjs/common";
import { InjectConnection } from "@nestjs/mongoose";
import { SkipThrottle } from "@nestjs/throttler";
import type { Connection } from "mongoose";

@Controller()
export class AppController {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  @SkipThrottle()
  @Get("health")
  health() {
    const dbReady = this.connection.readyState === 1;
    return {
      status: dbReady ? "ok" : "degraded",
      db: dbReady ? "connected" : "disconnected",
      timestamp: new Date().toISOString(),
    };
  }
}
