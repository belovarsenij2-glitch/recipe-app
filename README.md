# Что приготовить

Учебный проект: подбор рецептов по продуктам, которые есть дома, с регистрацией и входом.

## Архитектура

- `json-server` — порт **3001**, хранит `backend/data/db.json`.
- NestJS — порт **3000**, единственный, кто обращается к json-server.
- Angular 22 — порт **4200**, обращается только к NestJS.

## Запуск

Требуется Node.js 22.22+ (или 24.15+).

```bash
npm run install:all
npm run dev
```

Открыть http://localhost:4200

Отдельные процессы:

```bash
npm run dev:db
npm run dev:api
npm run dev:web
```

Остановить всё (освобождает порты 3000/3001/4200):

```bash
npm run dev:stop
```

`npm run dev` сам вызывает `dev:stop` перед стартом, поэтому повторный запуск
не падает с `Port 4200 is already in use` / `EADDRINUSE`.

## Тестовые аккаунты

| Роль | Email | Пароль |
| --- | --- | --- |
| user | `user@test.com` | `user123` |
| admin | `admin@test.com` | `admin123` |

На странице входа есть кнопки быстрого заполнения этих учёток.
Пароли в `db.json` хранятся как bcrypt-хеши.

## Авторизация

- `POST /users/register` — регистрация, устанавливает JWT в httpOnly-cookie,
  новому пользователю назначается роль `user`.
- `POST /users/login` — вход, устанавливает JWT в httpOnly-cookie.
- `GET /users/me` — текущий пользователь по cookie (без пароля).
- `GET /products/mine` и `GET /recipes/match` требуют авторизации.
- Роль хранится в поле `role` (`user` | `admin`), отдельного модуля админки нет.
- На фронтенде маршруты `/products` и `/recipes` защищены `authGuard`, который
  вызывает `AuthService.checkSession()` и при ошибке ведёт на `/auth/login`.

## Данные

`users` — пользователи с bcrypt-хешем пароля и ролью (`user` / `admin`).

`userProducts` — плоский массив связей, без отдельной сущности:

```json
[{ "userId": "1", "productId": "p1" }]
```

Продукты и рецепты общие для всех, а отметки «есть дома» — персональные.

В базе 50 продуктов и 42 рецепта. У каждого рецепта есть `pickCount` — сколько
раз его выбрали. Кнопка «Приготовить этот рецепт» увеличивает счётчик,
администратор видит число, обычный пользователь — только порядок
(внутри каждой секции популярные рецепты выше).

## Примечание

Штатный json-server 0.17 не умеет заменять коллекцию через `PUT /userProducts`.
Поэтому используется крошечный `backend/json-server.middleware.js`, который
принимает массив `{ userId, productId }` и перезаписывает его в `db.json`.
Остальная архитектура не меняется: backend по-прежнему общается с хранилищем
только по HTTP.

## Адрес API и окружения

Адрес backend задаётся в `Angular/src/environments/`:

- `environment.ts` — dev, `apiUrl: 'http://localhost:3000'` (используется `ng serve`);
- `environment.production.ts` — production, сейчас
  `apiUrl: 'https://recipe-api.onrender.com'`.

`angular.json` в конфигурации `production` подменяет первый файл вторым
(`fileReplacements`), поэтому `ng build` всегда берёт продовый адрес, а
`http.ts` просто читает `environment.apiUrl`.

Если сервис в Render называется иначе — не обязательно править код: на
Static Site задайте переменную окружения `API_URL`, и `npm run build` (через
`scripts/set-env.js`) сам подставит адрес в `environment.production.ts`.

## Деплой на Render

Два сервиса из одного репозитория.

### Static Site (фронтенд)

| Поле | Значение |
| --- | --- |
| Root Directory | `Angular` |
| Build Command | `npm ci && npm run build` |
| Publish Directory | `dist/recipe-app/browser` |

Переменная окружения (Environment):

- `API_URL` — публичный адрес backend, например
  `https://recipe-api-xxxx.onrender.com`.

После создания обязательно добавить в **Redirects/Rewrites**:

| Source | Destination | Action |
| --- | --- | --- |
| `/*` | `/index.html` | Rewrite |

Без этого обновление страницы на `/products` или `/recipes` даст 404 —
маршруты Angular обрабатываются на клиенте.

### Web Service (backend)

| Поле | Значение |
| --- | --- |
| Root Directory | `backend` |
| Build Command | `npm ci && npm run build` |
| Start Command | `npm run start:prod` |

`start:prod` поднимает **оба** процесса в одном сервисе: json-server на
внутреннем порту 3001 и NestJS на порту из `PORT`. Отдельная база данных
Rendera (Postgres) проекту не нужна — хранилище остаётся файловым
`backend/data/db.json`.

Переменные окружения:

- `JWT_SECRET` — случайная строка;
- `CORS_ORIGINS` — адрес сайта, например `https://recipe-app.onrender.com`
  (если не задан, разрешены `http://localhost:4200`, любой `*.onrender.com` и
  `https://recipe-app.onrender.com`).

Backend читает данные из json-server по `JSON_SERVER_URL`
(по умолчанию `http://127.0.0.1:3001`).

Проверка после деплоя: `https://<backend>/products` должен вернуть JSON
массив продуктов. Файловая система на Render эфемерная, поэтому
регистрации и отметки продуктов сбрасываются при каждом деплое.

### Cookie при разных доменах

Фронтенд и backend на Render — разные домены, поэтому cookie сессии ставится
как `SameSite=None; Secure`. Признак HTTPS backend определяет по заголовку
`X-Forwarded-Proto`, который проставляет прокси Render, — вручную ничего
переключать не нужно. Локально по HTTP остаётся `SameSite=Lax`.

## Альтернатива: Oracle Cloud + Nginx

Вариант с одним сервером: Nginx отдаёт статику Angular и проксирует `/api/`
на NestJS, поэтому в `Angular/src/environments/environment.production.ts`
перед сборкой нужно поставить `apiUrl: '/api'`.

Расчёт на Ubuntu 24.04, shape `VM.Standard.A1.Flex` (Always Free), публичный IPv4.

### 1. Сеть

В Security List открыть входящие **22** (лучше только со своего IP) и **80**.
Порты 3000, 3001, 4200 наружу не открываются — наружу смотрит только Nginx.

### 2. Проект на сервере

```bash
git clone https://github.com/belovarsenij2-glitch/recipe-app.git ~/recipe-app
```

Подключение к серверу (ключ создан локально, публичная часть загружена
в Oracle на шаге «Add SSH keys»):

```bash
ssh -i ~/.ssh/oracle_recipe_key ubuntu@<публичный_IP>
```

Если git-репозитория ещё нет, папку можно загрузить через `scp`/`rsync`,
но тогда не будет работать обновление через `deploy/deploy.sh`.

### 3. Установка одной командой

```bash
bash ~/recipe-app/deploy/setup.sh
```

Скрипт ставит Node.js 22, Nginx и PM2, выполняет `npm ci` во всех трёх
`package.json`, генерирует `deploy/.env` со случайным `JWT_SECRET`, собирает
backend и Angular, запускает процессы `recipe-db` и `recipe-api`, включает
автозапуск PM2 и подключает конфиг Nginx (отключая дефолтный сайт).

### 4. Проверка

```bash
pm2 list
curl http://localhost:3001/products   # json-server
curl http://localhost:3000/products   # NestJS
curl http://localhost/api/products    # Nginx -> NestJS
```

Затем открыть `http://<публичный_IP>` в браузере.

### 5. Обновление

```bash
bash deploy/deploy.sh
```

### Файлы деплоя

- `deploy/ecosystem.config.js` — процессы PM2;
- `deploy/nginx/recipe-app.conf` — сайт Nginx с проксированием `/api/`;
- `deploy/setup.sh` — первичная установка;
- `deploy/deploy.sh` — обновление;
- `deploy/.env` — секреты, создаётся на сервере и в git не попадает.

### HTTPS

На Oracle без TLS cookie ставится с `secure: false` (backend определяет это по
`X-Forwarded-Proto`), иначе браузер молча не сохранит её и вход перестанет
работать. После подключения домена и Certbot достаточно проксировать HTTPS —
`Secure` включится автоматически.
