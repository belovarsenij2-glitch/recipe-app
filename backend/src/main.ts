import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

const DEFAULT_ORIGINS = [
  'http://localhost:4200',
  'https://recipe-app.onrender.com',
];

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const allowedOrigins = (process.env.CORS_ORIGINS?.split(',') ?? DEFAULT_ORIGINS)
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
  });

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port, '0.0.0.0');
}

void bootstrap();
