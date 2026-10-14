# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

A NestJS backend (Fastify adapter) for "Fokin App" — an inventory and sales registration system. Persistence is MongoDB via Mongoose. Path aliases `@/*` → `src/*` and `@shared/*` → `src/shared/*` are configured in `tsconfig.json` and used throughout.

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
npx jest src/registros/suppliers/suppliers.service.spec.ts   # single file
npx jest -t "test name substring"            # single test by name
```

Jest config lives inline in `package.json`: `rootDir` is `src`, tests are files matching `*.spec.ts`, transformed with `ts-jest`.

## Environment configuration

`AppModule` loads env vars via `ConfigModule.forRoot` with `envFilePath: ${process.cwd()}/${process.env.NODE_ENV}.env` (see `src/app.module.ts` and `src/config/nest-env.config.ts`). This means **`NODE_ENV` must be set before starting the app**, and there must be a matching `<NODE_ENV>.env` file at the repo root (e.g. `development.env`, `local.env`, `production.env`, `release.env`). Only `start:local` sets `NODE_ENV` for you; for other scripts export it yourself (`cross-env NODE_ENV=development yarn start`).

Expected env vars: `APP_PORT`, `APP_ADDRESS`, `DATABASE_ADDRESS` (Mongo connection string), `DATABASE_PORT`.

The production Docker image (`Dockerfile`) hardcodes `NODE_ENV=release` and copies `release.env` into the image.

## Architecture

- **Entry point**: `src/main.ts` boots a Fastify-backed Nest app, reads `APP_PORT`/`APP_ADDRESS` from `ConfigService`, and applies a permissive CORS policy.
- **Global middleware**: `AppMiddleware` (`src/app.middleware.ts`) is applied to all routes for request/response logging.
- **Root module**: `src/app.module.ts` wires up `RegistrosModule`, `InventarioModule`, `ConfigModule`, async `MongooseModule` root connection, and `SuppliersModule` (note: `SuppliersModule` is also imported inside `RegistrosModule` — it's a shared sub-domain).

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

Response shapes are NOT colocated with the feature — they live centrally under `src/shared/response/` (e.g. `suppliers.response.ts`, `brand.response.ts`, `classification.response.ts`, `inventory-response.ts`), imported via the `@shared/*` alias.

### Domain structure

- **`registros`** (registrations) is the parent module aggregating sub-domains used when registering a sale: `payment-method`, `classifications`, `sellers`, `brands`, `suppliers`. Each is its own Nest module with its own controller/service/schema/dto, feature-imported into `RegistrosModule`.
- **`inventario`** (inventory) manages `Product` documents. A `Product` references `Brand`, `Classification`, and `Suppliers` by ObjectId (cross-module Mongoose refs — see `src/inventario/schema/product.schema.ts`). It also generates QR codes for products via `src/inventario/generators/codes-generator.ts` (using the `qrcode` package) and barcodes via `jsbarcode`.

### Conventions observed in existing code

- Controllers catch errors and rethrow as `HttpException` with an appropriate `HttpStatus` (see `SuppliersController`); follow this pattern for new endpoints rather than letting raw errors propagate.
- Services return Mongoose documents directly (typed against the `@shared/response/*` classes) rather than mapping to plain DTOs.
- Deletion endpoints use `@Query('id')` (e.g. `DELETE /suppliers/delete?id=...`) rather than route params, while inventory update/delete use `@Param('id')` — check the existing controller in a given feature before adding routes, since the convention isn't fully consistent across modules.
