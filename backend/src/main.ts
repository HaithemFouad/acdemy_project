import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import * as cookieParser from "cookie-parser";
import helmet from "helmet";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const expressApp = app.getHttpAdapter().getInstance() as {
    set?: (k: string, v: unknown) => void;
  };
  expressApp.set?.("trust proxy", 1);
  app.use(helmet());
  app.use(cookieParser());

  const corsOrigins = (
    process.env.CORS_ORIGIN ?? "http://localhost:3000,http://localhost:3001"
  )
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port, "0.0.0.0");
  console.log(`HRA NestJS Backend running on http://0.0.0.0:${port}`);
}

bootstrap();
