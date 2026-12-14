import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

// Адреса, которым разрешены запросы с cookie. Дополнительные можно передать
// через CORS_ORIGINS (через запятую) — например, свой домен.
const DEFAULT_ORIGINS = [
  'http://localhost:4200',
  'https://recipe-app.onrender.com',
];

// Фронтенд на Render всегда получает поддомен вида <name>.onrender.com,
// а имя сервиса задаётся в дашборде — поэтому разрешаем весь домен.
const ONRENDER_ORIGIN = /^https:\/\/[a-z0-9-]+\.onrender\.com$/i;

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const extraOrigins = (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const allowed = new Set([...DEFAULT_ORIGINS, ...extraOrigins]);

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (error: Error | null, allow?: boolean) => void,
    ) => {
      const ok =
        !origin || allowed.has(origin) || ONRENDER_ORIGIN.test(origin);
      callback(null, ok);
    },
    credentials: true,
  });

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port, '0.0.0.0');
}

void bootstrap();
