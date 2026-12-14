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

## Production и префикс `/api`

В dev-режиме фронтенд обращается к `http://localhost:3000`, а в production-сборке
использует префикс `/api`: Nginx срезает его и проксирует на NestJS, поэтому
эндпоинты backend (`/users/...`, `/products/...`, `/recipes/...`) не меняются.
Префикс нужен, чтобы `/products` и `/recipes` оставались клиентскими маршрутами
Angular, а не уходили в API при обновлении страницы. Конфиг Nginx лежит в
`deploy/nginx/recipe-app.conf`.

## Деплой на Oracle Cloud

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

Пока сайт работает по HTTP, cookie ставится с `secure: false` — иначе браузер
молча не сохранит её и вход перестанет работать. После подключения домена и
Certbot включите `secure: true` и запускайте API с `NODE_ENV=production`.
