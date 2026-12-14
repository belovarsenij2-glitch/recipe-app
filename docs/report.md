# Курсовая работа: «Что приготовить»

Веб-приложение для подбора рецептов по продуктам, которые есть дома, с
регистрацией и входом.

- Репозиторий: https://github.com/belovarsenij2-glitch/recipe-app
- Backend (Render Web Service): https://recipe-app-rj7u.onrender.com

Материал ниже разложен по разделам, которые обычно требуются в пояснительной
записке: постановка задачи, обоснование стека, архитектура, структура проекта,
модель данных, серверная и клиентская части, развёртывание, тестирование,
ограничения.

---

## 1. Постановка задачи

Пользователь отмечает продукты, которые есть у него дома, и получает список
рецептов, отсортированный по «совпадению»: сверху те, для которых всё есть,
ниже — те, где не хватает одного ингредиента, и далее остальные.

Функциональные требования:

1. Регистрация и вход по email/паролю, сессия сохраняется между запросами.
2. Каталог продуктов, сгруппированный по категориям; отметка «есть дома»
   персональна для каждого пользователя.
3. Подбор рецептов с процентом совпадения, списком недостающих продуктов и
   сортировкой по проценту и популярности.
4. Просмотр карточки рецепта: ингредиенты с количеством, пошаговое описание.
5. Фильтрация рецептов по тегам (сытное, вегетарианское, постное, духовка,
   гарнир, завтрак).
6. Кнопка «Приготовить этот рецепт» — счётчик `pickCount`; администратор видит
   числовое значение счётчика, обычный пользователь — только порядок рецептов.
7. Разграничение доступа: страницы `/products`, `/recipes`, `/profile` доступны
   только авторизованным.

## 2. Стек и обоснование выбора

| Слой | Технология | Почему |
| --- | --- | --- |
| Фронтенд | Angular 22, standalone-компоненты, signals, zoneless | современный «сигнальный» подход без зон, реактивные `computed` без ручных подписок |
| Бэкенд | NestJS 12 (TypeScript) | модульная структура, DI, декларативные контроллеры и исключения |
| Хранилище | json-server 0.17 поверх `db.json` | учебный проект: не нужен отдельный сервер БД, но сохраняется разделение «API ↔ хранилище по HTTP» |
| Аутентификация | JWT (jsonwebtoken), bcrypt | JWT в httpOnly-cookie защищает от чтения токена из JS, bcrypt — хеширование паролей |
| Сборка | Angular CLI (`@angular/build`), Nest CLI | стандартные инструменты, tree-shaking, хеширование файлов |
| Деплой | Render (Static Site + Web Service) или Oracle Cloud + Nginx + PM2 | два независимых варианта, оба описаны в репозитории |

Требования к окружению: Node.js 22.22+ / 24.15+ (проверяется в `deploy/setup.sh`).

## 3. Архитектура

```
┌────────────────────┐        HTTPS (fetch, credentials: include)
│  Angular 22 (SPA)  │ ─────────────────────────────────────────┐
│  localhost:4200    │                                          │
│  / Render Static   │                                          ▼
└────────────────────┘                            ┌──────────────────────────┐
                                                  │  NestJS 12 (REST API)    │
                                                  │  localhost:3000          │
                                                  │  / Render Web Service    │
                                                  └───────────┬──────────────┘
                                                              │ HTTP (fetch)
                                                              ▼
                                                  ┌──────────────────────────┐
                                                  │  json-server 0.17        │
                                                  │  localhost:3001          │
                                                  │  backend/data/db.json    │
                                                  └──────────────────────────┘
```

Ключевое архитектурное правило: **с json-server общается только backend**.
Фронтенд о существовании json-server не знает — он видит один REST API NestJS.
Это позволяет позже заменить json-server на настоящую СУБД, не меняя клиент.

В production-варианте на одном сервере (Oracle) схема дополняется Nginx: он
отдаёт собранную статику Angular и проксирует `/api/` на NestJS, поэтому
эндпоинты backend остаются без префикса.

## 4. Структура проекта

```
recipe-app/
├─ package.json                 # общие скрипты: dev, dev:stop, start:db
├─ stop-dev.ps1                 # освобождение портов 3000/3001/4200 (Windows)
├─ README.md                    # запуск, данные, деплой
├─ .gitignore / .gitattributes  # node_modules, dist, deploy/.env; eol=lf для *.sh
│
├─ backend/                     # NestJS
│  ├─ package.json              # build, start:dev, start:prod (+json-server)
│  ├─ nest-cli.json
│  ├─ tsconfig.json / tsconfig.build.json
│  ├─ json-server.middleware.js # PUT /userProducts (замена коллекции)
│  ├─ data/db.json              # «база»: products, recipes, users, userProducts
│  └─ src/
│     ├─ main.ts                # bootstrap, CORS, PORT
│     ├─ app.module.ts          # сборка модулей
│     ├─ app.controller.ts      # GET / — health-check
│     ├─ recipes/
│     │  ├─ recipes.module.ts
│     │  ├─ recipes.controller.ts
│     │  ├─ recipes.service.ts   # алгоритм подбора, счётчик pickCount
│     │  └─ database.service.ts  # доступ к json-server по HTTP + типы
│     └─ users/
│        ├─ users.module.ts
│        ├─ users.controller.ts
│        ├─ users.service.ts     # регистрация, вход, JWT-cookie, bcrypt
│        └─ dto/models.ts        # UserModelDTO, UserProductModelDTO, PublicUserDTO
│
├─ Angular/                     # SPA
│  ├─ package.json              # start (4200), build, prebuild (set-env)
│  ├─ angular.json              # build-конфигурации, fileReplacements
│  ├─ tsconfig.json / tsconfig.app.json
│  ├─ scripts/set-env.js        # подстановка API_URL при сборке на Render
│  └─ src/
│     ├─ main.ts                # bootstrapApplication + provideRouter, zoneless
│     ├─ index.html
│     ├─ styles.css             # дизайн-токены (--green, --line, --surface …)
│     ├─ environments/
│     │  ├─ environment.ts              # dev:  http://localhost:3000
│     │  └─ environment.production.ts   # prod: https://recipe-api…onrender.com
│     └─ app/
│        ├─ app.ts              # каркас: шапка, навигация, router-outlet
│        ├─ app.routes.ts       # маршруты + authGuard
│        ├─ page/
│        │  ├─ auth/login/      # вход + кнопки быстрого заполнения
│        │  ├─ auth/register/   # регистрация
│        │  ├─ products/        # продукты по категориям, отметки «есть дома»
│        │  ├─ recipes/         # подбор рецептов, фильтры, раскрытие карточки
│        │  └─ profile/         # профиль и выход
│        └─ shared/
│           ├─ interfaces/interfaces.ts   # ProductType, RecipeType, MatchResultType…
│           ├─ services/http.ts          # обёртка над fetch
│           ├─ services/api.service.ts   # продукты, совпадения, pickCount (signals)
│           ├─ services/auth.service.ts  # текущий пользователь, isAdmin
│           ├─ services/user.service.ts  # register/login/me/logout
│           ├─ services/auth.guard.ts    # защита маршрутов
│           └─ img/user-img.png
│
└─ deploy/
   ├─ setup.sh                 # первичная установка на Ubuntu (Node, Nginx, PM2)
   ├─ deploy.sh                # обновление: git pull, сборка, перезапуск
   ├─ ecosystem.config.js      # процессы PM2: recipe-db, recipe-api
   └─ nginx/recipe-app.conf    # статика + проксирование /api/ на NestJS
```

## 5. Модель данных

Хранилище — один JSON-файл `backend/data/db.json` с четырьмя коллекциями.
Объём: 50 продуктов, 42 рецепта, 3 пользователя, 88 связей «пользователь–продукт».

### `products`

```json
{
  "id": "p1",
  "name": "Картофель",
  "category": "овощи",
  "nutrition": { "calories": 77, "protein": 2, "fat": 0.4, "carbs": 16.3 }
}
```

Категории: овощи, крупы, мясо, молочка, бобовые, хлеб, рыба, фрукты, прочее.

### `recipes`

```json
{
  "id": "r1",
  "title": "Картофельное пюре",
  "cookingTimeMin": 30,
  "tags": ["гарнир"],
  "ingredients": [
    { "productId": "p1", "amount": "800 г" },
    { "productId": "p19", "amount": "150 мл" }
  ],
  "steps": ["Очистите картофель…", "…"],
  "pickCount": 3
}
```

Теги: сытное, вегетарианское, постное, духовка, гарнир, завтрак.

### `users`

```json
{
  "id": "1",
  "email": "user@test.com",
  "password": "$2b$10$…",
  "name": "Тестовый пользователь",
  "role": "user"
}
```

`password` — bcrypt-хеш (cost 10); наружу поле не отдаётся (`PublicUserDTO`).

### `userProducts`

Плоский массив связей «многие ко многим» без отдельной сущности:

```json
[{ "userId": "1", "productId": "p1" }]
```

Продукты и рецепты общие для всех пользователей, отметки «есть дома» —
персональные. Такая схема выбрана вместо вложенных массивов, потому что
json-server умеет фильтровать плоские коллекции (`users?email=…`) и её проще
перезаписывать одним запросом.

## 6. Серверная часть

### 6.1 Модули

- `AppModule` — собирает `UsersModule`, `RecipesModule`, регистрирует
  `AppController` (health-check `GET /`).
- `UsersModule` — регистрация, вход, выход, выдача текущего пользователя.
- `RecipesModule` — продукты, совпадения, рецепты и счётчик `pickCount`.

`DatabaseService` инкапсулирует работу с json-server: методы `read`, `write`,
`post`, `patch` построены на `fetch`, адрес берётся из `JSON_SERVER_URL`
(по умолчанию `http://127.0.0.1:3001`).

### 6.2 REST API

| Метод | Путь | Доступ | Назначение |
| --- | --- | --- | --- |
| GET | `/` | — | health-check `{ ok: true, service: "recipe-api" }` |
| GET | `/products` | — | все продукты |
| GET | `/products/mine` | JWT | id продуктов текущего пользователя |
| POST | `/products/mine` | JWT | `{ productId, has }` — поставить/снять отметку |
| GET | `/recipes/match` | JWT | подбор рецептов с процентом и недостающими |
| GET | `/recipes/:id` | — | один рецепт (404, если нет) |
| POST | `/recipes/:id/pick` | JWT | увеличить `pickCount` на 1 |
| POST | `/users/register` | — | регистрация, ставит cookie |
| POST | `/users/login` | — | вход, ставит cookie |
| GET | `/users/me` | JWT | текущий пользователь без пароля |
| POST | `/users/logout` | — | очищает cookie |

### 6.3 Алгоритм подбора рецептов

`RecipesService.getMatches(userId)`:

1. Параллельно (`Promise.all`) читает рецепты, отмеченные продукты пользователя
   и весь каталог продуктов.
2. Для каждого рецепта считает недостающие ингредиенты и процент:

```ts
const missingIds = recipe.ingredients
  .map((ingredient) => ingredient.productId)
  .filter((id) => !haveIds.has(id));

const percent = Math.round(
  ((recipe.ingredients.length - missingIds.length) / recipe.ingredients.length) * 100,
);
```

3. Сортирует: по проценту (убывание) → по `pickCount` → по признаку «не хватает
   ровно одного ингредиента».
4. Дополнительно отдаёт `almostReady` и массив `missing` с полными объектами
   продуктов, чтобы клиент не делал второй запрос.

Сложность — O(R·I + P), где R — число рецептов, I — среднее число ингредиентов,
P — число продуктов.

### 6.4 Аутентификация и сессия

- Пароль: `bcrypt.hash(password, 10)`, сравнение — `bcrypt.compare`.
- Токен: JWT HS256, payload `{ sub: userId }`, срок жизни 7 дней,
  секрет из `JWT_SECRET` (в dev — резервная строка).
- Передача: `httpOnly`-cookie `token`, `path=/`, `maxAge = 7 дней`,
  `SameSite`/`Secure` определяются по протоколу запроса.
- Проверка: `UsersService.userIdFromRequest(req)` читает cookie, верифицирует
  подпись и возвращает `sub`; при ошибке — `401 Unauthorized`.
- Контроллеры получают пользователя через `@Req()`, `@Res({ passthrough: true })`
  нужен только для установки cookie.

Фрагмент установки cookie (учитывает работу за прокси Render/Nginx):

```ts
const forwarded = req.headers['x-forwarded-proto'];
const protocol =
  (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0].trim() ??
  req.protocol;
const secure = protocol === 'https';

res.cookie(COOKIE_NAME, token, {
  httpOnly: true,
  sameSite: secure ? 'none' : 'lax',
  secure,
  path: '/',
  maxAge: SESSION_TTL_MS,
});
```

Почему так: фронтенд и backend на Render — разные домены, поэтому обычная
`SameSite=Lax` cookie не отправится, а `SameSite=None` требует HTTPS. Один и
тот же код работает и локально по HTTP (`Lax`), и в проде по HTTPS (`None`).

### 6.5 CORS

```ts
app.enableCors({
  origin: (origin, callback) => {
    const ok = !origin || allowed.has(origin) || ONRENDER_ORIGIN.test(origin);
    callback(null, ok);
  },
  credentials: true,
});
```

Разрешены `localhost:4200`, любой `https://*.onrender.com` и дополнительные
адреса из `CORS_ORIGINS`. `credentials: true` обязателен — иначе браузер не
приложит cookie к запросу.

### 6.6 Особенность json-server

json-server 0.17 не умеет заменять целую коллекцию через `PUT`. Поэтому
добавлен `backend/json-server.middleware.js`: он перехватывает
`PUT /userProducts`, валидирует массив `{ userId, productId }` и перезаписывает
коллекцию через `req.app.db`. Остальная архитектура не меняется — backend
по-прежнему общается с хранилищем только по HTTP.

### 6.7 Запуск и порт

```ts
const port = Number(process.env.PORT ?? 3000);
await app.listen(port, '0.0.0.0');
```

`PORT` нужен для Render (платформа сама назначает порт). Скрипт `start:prod`
поднимает оба процесса в одном сервисе:

```
concurrently "json-server data/db.json --port 3001 …" "node dist/main"
```

## 7. Клиентская часть

### 7.1 Точка входа и маршрутизация

```ts
bootstrapApplication(App, {
  providers: [provideRouter(routes), provideZonelessChangeDetection()],
});
```

Приложение zoneless: изменения представления инициируются сигналами, а не зоной.

| Путь | Компонент | Защита |
| --- | --- | --- |
| `/` | редирект на `/products` | — |
| `/products` | `Products` | `authGuard` |
| `/recipes` | `Recipes` | `authGuard` |
| `/profile` | `Profile` | `authGuard` |
| `/auth/login` | `Login` | — |
| `/auth/register` | `Register` | — |

`authGuard` — функциональный guard: вызывает `AuthService.checkSession()`
(запрос `GET /users/me`), при ошибке возвращает `UrlTree` на `/auth/login`.

### 7.2 Состояние на сигналах

`ApiService` хранит данные в сигналах и отдаёт производные выборки:

```ts
readonly allProducts = signal<ProductType[]>([]);
readonly matches = signal<MatchResultType[]>([]);

readonly fullMatches = computed(() =>
  this.matches().filter((match) => match.percent === 100),
);
readonly almostReadyMatches = computed(() =>
  this.matches().filter((match) => match.almostReady && match.percent < 100),
);
readonly otherMatches = computed(() =>
  this.matches().filter((match) => !match.almostReady && match.percent < 100),
);
```

`toggleProduct` работает оптимистично: сначала меняет локальное состояние,
затем отправляет запрос, при ошибке откатывает его.

`AuthService` хранит `user = signal<UserType | null>(null)` и производный
`isAdmin` — от него зависит отображение числа `pickCount` в рецептах.

### 7.3 Слой HTTP

`shared/services/http.ts` — тонкая обёртка над `fetch`:

```ts
const API_URL = environment.apiUrl;

export async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, { credentials: 'include' });
  if (!response.ok) return fail(response);
  return response.json() as Promise<T>;
}
```

`credentials: 'include'` обязателен для отправки httpOnly-cookie; `fail`
разбирает тело ошибки NestJS (`message` может быть строкой или массивом).

### 7.4 Компоненты

| Компонент | Ответственность |
| --- | --- |
| `App` | шапка, навигация с активным пунктом, имя/аватар, выход |
| `Login` / `Register` | реактивные формы (`FormBuilder`, `Validators`), ошибки, состояние загрузки |
| `Products` | группировка продуктов по категориям через `computed`, переключение отметок |
| `Recipes` | секции «всё есть / не хватает одного / остальные», фильтр по тегам, раскрытие карточки, `pickCount` |
| `Profile` | данные пользователя, роль, выход |

`Recipes` использует `NgTemplateOutlet`, чтобы описать карточку рецепта один раз
и применить её к трём секциям, а фильтрацию по категории делает через
`computed` поверх сигналов — без ручных подписок и `ngOnDestroy`.

### 7.5 Конфигурация адреса API

- `environment.ts` — dev, `http://localhost:3000`.
- `environment.production.ts` — production, адрес backend.
- `angular.json` → `configurations.production.fileReplacements` подменяет dev
  на prod при `ng build`.
- `scripts/set-env.js` (шаг `prebuild`) перезаписывает prod-файл, если задана
  переменная окружения `API_URL` — так адрес задаётся в дашборде Render без
  правки кода.

Для варианта с одним сервером (Oracle + Nginx) в `environment.production.ts`
указывается относительный `apiUrl: '/api'`.

## 8. Развёртывание

### 8.1 Render (использованный вариант)

Два сервиса из одного репозитория:

**Static Site (фронтенд)**

| Параметр | Значение |
| --- | --- |
| Root Directory | `Angular` |
| Build Command | `npm ci && npm run build` |
| Publish Directory | `dist/recipe-app/browser` |
| Redirect | `/*` → `/index.html`, Rewrite |
| Env | `API_URL` (опционально) |

Правило Rewrite нужно потому, что маршруты Angular обрабатываются на клиенте:
без него запрос `/products` уходит на сервер и возвращает 404.

**Web Service (backend)**

| Параметр | Значение |
| --- | --- |
| Root Directory | `backend` |
| Build Command | `npm ci && npm run build` |
| Start Command | `npm run start:prod` |
| Env | `JWT_SECRET`, при необходимости `CORS_ORIGINS` |

`start:prod` поднимает json-server и NestJS в одном контейнере. Файловая
система Render эфемерная: `db.json` сбрасывается к состоянию из репозитория при
каждом деплое — для учебного проекта допустимо.

### 8.2 Oracle Cloud + Nginx (альтернатива)

1. Security List: входящие 22 и 80; внутри Ubuntu дополнительно открыть 80
   правилами iptables.
2. `git clone` репозитория, затем `bash deploy/setup.sh`.
3. `setup.sh` ставит Node.js 22, Nginx, PM2; выполняет `npm ci` в трёх
   `package.json`; генерирует `deploy/.env` со случайным `JWT_SECRET`; собирает
   backend и Angular; запускает процессы `recipe-db` и `recipe-api`; подключает
   конфиг Nginx и отключает дефолтный сайт.
4. `pm2 startup` + `pm2 save` — автозапуск после перезагрузки.
5. Обновление — `bash deploy/deploy.sh` (git pull, пересборка, reload).

Конфиг Nginx: `root` указывает на `Angular/dist/recipe-app/browser`,
`location /api/` проксирует на `127.0.0.1:3000`, остальное отдаётся через
`try_files $uri $uri/ /index.html`.

## 9. Проверка работоспособности

Локально:

```bash
npm run install:all
npm run dev            # json-server 3001 + NestJS 3000 + Angular 4200
```

Проверка API:

```bash
curl http://localhost:3001/products   # json-server
curl http://localhost:3000/products   # NestJS
curl -i http://localhost:3000/users/me  # 401 без cookie
```

Тестовые аккаунты:

| Роль | Email | Пароль |
| --- | --- | --- |
| user | `user@test.com` | `user123` |
| admin | `admin@test.com` | `admin123` |

Сценарии приёмки:

1. Вход существующим пользователем → редирект на `/products`.
2. Отметка продуктов → переход в `/recipes` → процент совпадения меняется.
3. Обновление страницы на `/products` (в проде) → 200, а не 404.
4. «Приготовить этот рецепт» → `pickCount` растёт; у admin видно число, у
   user — только порядок.
5. Выход → `/users/me` возвращает 401, защищённые маршруты ведут на логин.

## 10. Ограничения и направления развития

- Хранилище — один JSON-файл: нет транзакций и конкурентного доступа; на Render
  данные сбрасываются при деплое. Следующий шаг — PostgreSQL + TypeORM/Prisma;
  слой `DatabaseService` изолирует замену.
- JWT без refresh-токена и без отзыва: выход очищает cookie, но сам токен
  остаётся валидным до истечения срока.
- Нет ролей-гардов на бэкенде: роль `admin` влияет только на отображение
  счётчика; отдельного модуля админки нет.
- Нет пагинации и поиска по каталогу — при 50 продуктах не требуется.
- CORS разрешает весь домен `*.onrender.com` — компромисс ради удобства
  деплоя; для реального проекта список адресов задавался бы явно.
- Нет автотестов: проверка ручная и через `curl` (в `setup.sh` — smoke-тесты
  трёх эндпоинтов).

## 11. Соответствие разделам пояснительной записки

| Раздел отчёта | Материал |
| --- | --- |
| Введение, актуальность | п. 1 |
| Анализ средств разработки | п. 2 |
| Проектирование архитектуры | п. 3, схема взаимодействия |
| Структура проекта | п. 4 |
| Проектирование данных | п. 5 |
| Реализация серверной части | п. 6 (API, алгоритм, авторизация) |
| Реализация клиентской части | п. 7 |
| Развёртывание | п. 8 |
| Тестирование | п. 9 |
| Заключение, развитие | п. 10 |
