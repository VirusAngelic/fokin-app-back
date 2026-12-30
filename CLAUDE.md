# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

A NestJS 12 backend (Fastify adapter) for "Fokin App" — an inventory and sales registration system. Persistence is MongoDB via Mongoose. Path aliases `@/*` → `src/*` and `@shared/*` → `src/shared/*` are configured in `tsconfig.json` and used throughout (`src/shared/` no longer exists: see "Responses" below).

Spec-kit features live in `specs/` (`001-remove-centralized-responses`, `002-server-health-endpoint`); `docs/` holds candidate classification/brand data (CSV/JSON/MD), not API docs.

## Commands

```bash
# install
yarn install

# run (requires NODE_ENV set — see Environment config below)
yarn start            # nest start
yarn start:dev        # nest start --watch
yarn start:local      # NODE_ENV=local nest start --watch
yarn start:debug      # nest start --debug --watch
yarn start:prod       # node dist/main (run after `yarn build`)

# build
yarn build

# lint / format
yarn lint              # eslint --fix on src/apps/libs/test
yarn format             # prettier --write on src/ and test/

# tests
yarn test                                    # all unit tests (*.spec.ts)
yarn test:watch
yarn test:cov
yarn test:e2e                                # uses test/jest-e2e.json
yarn test src/registros/suppliers/suppliers.service.spec.ts   # single file
yarn test -t "test name substring"           # single test by name
```

Jest config lives inline in `package.json`: `rootDir` is `src`, tests are files matching `*.spec.ts`, transformed with `ts-jest`. Every test script goes through `cross-env NODE_OPTIONS=--experimental-vm-modules`, so run them via `yarn` rather than bare `npx jest`.

## Environment configuration

`AppModule` loads env vars via `ConfigModule.forRoot` with `envFilePath: ${process.cwd()}/${process.env.NODE_ENV}.env` (see `src/app.module.ts` and `src/config/nest-env.config.ts`). This means **`NODE_ENV` must be set before starting the app**, and there must be a matching `<NODE_ENV>.env` file at the repo root (e.g. `development.env`, `local.env`, `production.env`, `release.env`). Only `start:local` sets `NODE_ENV` for you; for other scripts export it yourself (`cross-env NODE_ENV=development yarn start`).

Expected env vars: `APP_PORT`, `APP_ADDRESS`, `DATABASE_ADDRESS` (Mongo connection string), `DATABASE_PORT`, `FRONTEND_URL` (the front's origin, e.g. `http://localhost:3000`). `FRONTEND_URL` is used for CORS (`main.ts`, with `credentials: true`) and as the session `trustedOrigins`. `configureEnv` (`src/config/nest-env.config.ts`) maps the first four into `ConfigService` keys (`port`, `address`, `database.mongoAddress`, `database.mongoPort`); note `main.ts` reads `APP_PORT`/`APP_ADDRESS` directly. Only `local.env` and `release.env` define `FRONTEND_URL` today — add it to any other env file you use.

The production Docker image (`Dockerfile`) hardcodes `NODE_ENV=release` and copies `release.env` into the image.

## Architecture

- **Entry point**: `src/main.ts` boots a Fastify-backed Nest app, reads `APP_PORT`/`APP_ADDRESS` from `ConfigService`, enables shutdown hooks (so SSE streams close on SIGINT/SIGTERM), restricts CORS to `FRONTEND_URL` with credentials, and registers a global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`) — DTOs reject unknown fields.
- **Global middleware**: `AppMiddleware` (`src/app.middleware.ts`) is applied to all routes for request/response logging.
- **Root module**: `src/app.module.ts` wires up `RegistrosModule`, `InventarioModule`, `AuthModule`, `UsersModule`, `HealthModule`, `ConfigModule` (global), async `MongooseModule` root connection, and `SuppliersModule` (note: `SuppliersModule` is also imported inside `RegistrosModule` — it's a shared sub-domain).
- **Rate limiting**: `ThrottlerModule` (100 req/min) with `ThrottlerGuard` as `APP_GUARD`; `POST /auth/sign-in` is tightened to 5/min via `@Throttle`.
- **Authentication**: `@nestjs/authentication` (`AuthenticationModule.forRootAsync`) provides cookie-session auth (absolute TTL 1d, idle TTL 30m, in-memory session storage allowed unless `NODE_ENV=release`). Since it is registered globally, **routes require a session unless marked `@Public()`**.

### Feature module layout

Each domain feature (e.g. `registros/suppliers`, `registros/brands`, `registros/classifications`, `registros/sellers`, `registros/payment-method`, `inventario`) follows the same Nest convention:

```
<feature>/
  <feature>.module.ts        # registers MongooseModule.forFeature + controller/provider
  <feature>.controller.ts    # HTTP routes, thin — delegates to service
  <feature>.service.ts       # business logic, injects the Mongoose Model
  dto/                       # class-validator DTOs for request bodies
  schema/                    # @Schema()-decorated Mongoose classes + SchemaFactory
```

### Responses

There is no centralized response layer anymore (spec `001-remove-centralized-responses`): `src/shared/response/` was removed. Services return the Mongoose result directly (shaped with e.g. `.select('-__v')`/`.lean()` so `__v` is not exposed), and there is **no `{status, message, data}` envelope** — the front must not expect one. Errors are real HTTP errors (`HttpException`/Nest exceptions), not a 200 with an error body.

### Auth, users and health

- **`auth`** (`src/auth`): `POST /auth/sign-up` (public), `POST /auth/sign-in` (public, 200, returns `{ id, userName, fullName }` and sets the session cookie; 401 `Forbidden session` on bad credentials), `POST /auth/sign-out` (204), `GET /auth/me` (current user). `SessionAuthProvider` resolves the session's `userId` against the `User` model; passwords are hashed with `PasswordHasher`.
- **`users`** (`src/users`): `User` schema (`userName`, `sellerEmail`, `password`, `fullName`, `PIN`, `isActive`, timestamps `dateCreated`/`lastModified`) and `UsersService`.
- **`health`** (`src/health`): `GET /health/stream` is a public SSE stream (`@Sse`) reporting server/Mongo availability. `HealthService` checks the Mongoose connection every 5 s (3 s timeout), emits on change, and sends a heartbeat every 15 s. Consumed by the front's login screen.

### Domain structure

- **`registros`** (registrations) is the parent module aggregating sub-domains used when registering a sale: `payment-method`, `classifications`, `sellers`, `brands`, `suppliers`. Each is its own Nest module with its own controller/service/schema/dto, feature-imported into `RegistrosModule`.
- **`inventario`** (inventory) manages `Product` documents. A `Product` references `Brand`, `Classification`, and `Suppliers` by ObjectId (cross-module Mongoose refs — see `src/inventario/schema/product.schema.ts`). It also generates QR codes for products via `src/inventario/generators/codes-generator.ts` (using the `qrcode` package) and barcodes via `jsbarcode`.

### Conventions observed in existing code

- Controllers catch errors and rethrow as `HttpException` with an appropriate `HttpStatus` (see `SuppliersController`); follow this pattern for new endpoints rather than letting raw errors propagate.
- Services return Mongoose results directly rather than mapping to plain DTOs (see "Responses").
- Registry routes (`brands`, `classifications`, `suppliers`, `sellers`, `payment-method`) share the shape `POST /<feature>/add`, `GET /<feature>`, `DELETE /<feature>/delete?id=...` (`@Query('id')`). Inventory uses `@Param('id')`: `POST /inventory/add`, `GET /inventory`, `GET|PATCH|DELETE /inventory/:id`, `POST /inventory/:id/generateQrCode`. Check the existing controller in a given feature before adding routes, since the convention isn't fully consistent across modules.
