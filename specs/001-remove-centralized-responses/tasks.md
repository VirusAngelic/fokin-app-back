---

description: "Task list for 001-remove-centralized-responses"
---

# Tasks: Eliminar el patrón de respuestas centralizadas

**Input**: Design documents from `/specs/001-remove-centralized-responses/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/response-contracts.md, quickstart.md

**Tests**: FR-006/SC-004 explicitly require existing `*.spec.ts` files to be updated (imports/types only for Grupo A, behavior assertions for Grupo B) and to stay green — so test-update tasks are included per story, not as a strict "write failing tests first" TDD gate (this is a refactor of already-passing code, not new functionality).

**Organization**: Tasks are grouped by user story (US1/US2/US3, matching spec.md's priorities P1/P2/P3) so each story stays independently testable per its own "Independent Test" criterion in spec.md.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1, US2, or US3 — omitted for Setup/Foundational/Polish tasks
- File paths are exact and repo-relative

## Phase 1: Setup

**Purpose**: Establish a baseline before touching any file.

- [x] T001 Run `yarn test` from the repo root and record the current passing baseline (all `*.spec.ts` green) before making any change, so later phases can detect regressions introduced by this refactor rather than pre-existing failures — **actual baseline was 2/14 suites passing**; the other 12 failed for two pre-existing, unrelated reasons: (a) `package.json`'s `jest` config had no `moduleNameMapper` for the `@/*`/`@shared/*` aliases `tsconfig.json` defines, so every spec transitively importing via those aliases failed to resolve; (b) every one of those 12 spec files is unmodified `nest generate` boilerplate with no mock for the `@InjectModel(...)` dependency, so `TestingModule.compile()` failed even on "should be defined". Fixed both as prerequisites (see Phase 6 note) so `yarn test` can meaningfully gate this feature

**Checkpoint**: Baseline captured — safe to start Foundational phase.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The one schema change both US1 (direct-result adaptation) and US3 (unchanged-body-except-`__v`) depend on for the three Grupo A modules. Per `research.md` Decisión 2, `Model.create()` cannot apply a field projection, so excluding `__v` consistently across create/getAll/delete requires a schema-level flag rather than per-query `.select()`.

**⚠️ CRITICAL**: No Grupo A user-story work should be considered done until this phase is complete.

- [x] T002 [P] Add `versionKey: false` to the `@Schema()` decorator on `Brand` in `src/registros/brands/schema/brand.schema.ts` — verified applied
- [x] T003 [P] Add `versionKey: false` to the `@Schema()` decorator on `Classification` in `src/registros/classifications/schema/classification.schema.ts` — verified applied
- [x] T004 [P] Add `versionKey: false` to the `@Schema()` decorator on `Suppliers` in `src/registros/suppliers/schema/suppliers.schema.ts` — verified applied

**Checkpoint**: `__v` exclusion is now automatic for Brand/Classification/Suppliers on every operation — User Story 1 can proceed.

---

## Phase 3: User Story 1 - Eliminar las definiciones centralizadas y sus referencias (Priority: P1) 🎯 MVP

**Goal**: `src/shared/response/` and all 8 files in it no longer exist; none of the 8 importing files reference `@shared/response` (or an equivalent relative path); each adapts its return value per FR-003 — Grupo A (`brands`, `classifications`, `suppliers`) returns the Mongoose operation result directly (now `__v`-free thanks to Phase 2); Grupo B (`sellers`, `payment-method`, `inventario` registerProduct) drops the `GenericResponse` wrapper and returns the Mongoose operation result directly, throwing a real `Error` instead of building a `{status: 500}` body when the operation signals failure.

**Independent Test**: `src/shared/response/` no longer exists as a directory, and a text search for `@shared/response` (or `from '@shared/response'`/equivalent relative path) returns zero matches under `src/` (SC-001).

### Implementation for User Story 1

- [x] T005 [P] [US1] Remove the `BrandResponse` import and type annotations in `src/registros/brands/brands.service.ts`; let `createBrand`, `getAllBrands`, `deleteBrand` return the Mongoose operation result directly (compiler-inferred type)
- [x] T006 [P] [US1] Remove the `BrandResponse` import and type annotations in `src/registros/brands/brands.controller.ts`
- [x] T007 [P] [US1] Remove the `ClassificationResponse` import and type annotations in `src/registros/classifications/classifications.service.ts`; let `createClassification`, `getAllClassifications`, `deleteClassification` return the Mongoose operation result directly
- [x] T008 [P] [US1] Remove the `ClassificationResponse` import and type annotation in `src/registros/classifications/classifications.controller.ts`
- [x] T009 [P] [US1] Remove the `SuppliersResponse` import and type annotations in `src/registros/suppliers/suppliers.service.ts`; let `createSupplier`, `getAllSuppliers` return the Mongoose operation result directly (`deleteSupplier` already returns a bare `string` unrelated to `SuppliersResponse` — leave it as-is)
- [x] T010 [P] [US1] Remove the `GenericResponse`/`SellerResponse` wrapper construction in `src/registros/sellers/sellers.service.ts`; `createSeller` and `getAllSellers` return the Mongoose operation result directly; `deleteSeller` throws an `Error` when `sellerModel.findByIdAndDelete(id)` resolves to `null` instead of building a `{status: 500}` body (research.md Decisión 3)
- [x] T011 [P] [US1] Remove the `GenericResponse`/`PaymentMethodResponse` wrapper construction in `src/registros/payment-method/payment-method.service.ts`; apply the same direct-result/throw-on-null pattern as T010 to `createPaymentMethod`, `getAllPaymentMethods`, `deletePaymentMethod` — verified applied (previous `[x]` mark predated the actual edit)
- [x] T012 [P] [US1] Remove the `InventoryResponse` wrapper construction in `registerProduct` in `src/inventario/inventario.service.ts`; return the created `Product` document directly instead of `{status, message, data: register.id}` — verified applied (previous `[x]` mark predated the actual edit)
- [x] T013 [US1] Delete the directory `src/shared/response/` and all 8 files in it (`brand.response.ts`, `classification.response.ts`, `generic-response.ts`, `index.ts`, `inventory-response.ts`, `payment-method.response.ts`, `seller.response.ts`, `suppliers.response.ts`) — depends on T005–T012 being complete, since only then has every importer stopped referencing it — verified applied (previous `[x]` mark predated the actual deletion)
- [x] T014 [US1] Verify zero remaining references: search `src/` for `@shared/response` (and relative-path equivalents) and confirm no matches (SC-001); confirm `yarn build`/`tsc` has no unresolved-import errors — `grep -rn "@shared/response" src/` returns zero matches; `npx tsc --noEmit` is clean

**Checkpoint**: User Story 1 is fully functional and independently testable — the directory is gone, nothing imports it, and every former importer compiles and returns its operation's result directly.

---

## Phase 4: User Story 2 - Conservar el manejo consistente de errores (Priority: P2)

**Goal**: `SellersController`, `PaymentMethodController`, and the registration endpoint of `InventoryController` — which had no error handling at all before this feature — gain the same `try/catch` → `HttpException` pattern already used by `SuppliersController`, so the `Error` thrown in T010–T012 becomes a real HTTP error status (FR-004/SC-005) instead of the old `status: 500` field inside a 200/201 body. Error paths that already worked (`SuppliersController`, `InventoryController`'s non-create endpoints) must keep responding with the same `HttpStatus` as before (FR-004, SC-003).

**Independent Test**: Existing `suppliers.controller`/`inventario.controller` unit tests covering error routes stay green without modifying their status-code/exception expectations; new/updated tests for `sellers`, `payment-method`, and `inventario` registration confirm a real HTTP error status is returned instead of a 200/201 with `status: 500` in the body.

### Implementation for User Story 2

- [x] T015 [P] [US2] Add `try/catch` → `throw new HttpException(..., HttpStatus.INTERNAL_SERVER_ERROR)` around the `createSeller`, `getAllSellers`, and `removeSeller` service calls in `src/registros/sellers/sellers.controller.ts`, mirroring the pattern in `src/registros/suppliers/suppliers.controller.ts` (research.md Decisión 3/5) — implemented as `async`/`await` inside `try` (unlike `SuppliersController`'s non-awaited version) so the `catch` actually fires on a rejected promise
- [x] T016 [P] [US2] Add `try/catch` → `throw new HttpException(..., HttpStatus.INTERNAL_SERVER_ERROR)` around the `createPaymentMethod`, `getAllPaymentMethods`, and `deletePaymentMethod` service calls in `src/registros/payment-method/payment-method.controller.ts`
- [x] T017 [P] [US2] Add `try/catch` → `throw new HttpException(..., HttpStatus.INTERNAL_SERVER_ERROR)` around the `registerProduct` service call in `src/inventario/inventario.controller.ts`
- [x] T018 [US2] Update error-path assertions in `src/registros/sellers/sellers.controller.spec.ts` and `src/registros/sellers/sellers.service.spec.ts` to expect an `HttpException`/`HttpStatus.INTERNAL_SERVER_ERROR` instead of a `{status: 500}` body (FR-006) — depends on T010, T015 — rewritten with proper `getModelToken`/service mocks (previously non-functional `nest generate` boilerplate with no DI mock at all)
- [x] T019 [US2] Update error-path assertions in `src/registros/payment-method/payment-method.controller.spec.ts` and `src/registros/payment-method/payment-method.service.spec.ts` analogous to T018 — depends on T011, T016
- [x] T020 [US2] Update error-path assertions in `src/inventario/inventario.controller.spec.ts` and `src/inventario/inventario.service.spec.ts` for `registerProduct` analogous to T018 — depends on T012, T017 — verified applied (previous `[x]` mark predated the actual edit)
- [x] T021 [P] [US2] Run `src/registros/suppliers/suppliers.controller.spec.ts` and the non-registration tests in `src/inventario/inventario.controller.spec.ts` and confirm their existing error-path assertions (status code/exception) still pass unmodified (SC-003 regression check) — both files' DI mocks were also broken (same pre-existing boilerplate issue); fixed and added a regression test for `SuppliersController`'s unchanged `INTERNAL_SERVER_ERROR` usage without touching its source

**Checkpoint**: User Stories 1 AND 2 both work independently — every affected controller now has real, consistent error handling.

---

## Phase 5: User Story 3 - El cuerpo de las respuestas exitosas cambia solo donde hoy existe un wrapper (Priority: P3)

**Goal**: Confirm and encode in tests that the success-response body matches `contracts/response-contracts.md`: Grupo A endpoints (`brands`, `classifications`, `suppliers`) return the same fields/values as before minus `__v`; Grupo B endpoints (`sellers`, `payment-method`, `inventario` registration) return the raw Mongoose result instead of the `{status, message, data}` wrapper.

**Independent Test**: For the same example request per affected endpoint, the response body before/after this feature matches the corresponding row in `contracts/response-contracts.md`.

### Implementation for User Story 3

- [x] T022 [P] [US3] Update success-body assertions in `src/registros/brands/brands.service.spec.ts` and `src/registros/brands/brands.controller.spec.ts` to confirm `__v` is absent from `createBrand`/`getAllBrands`/`deleteBrand` results, changing imports/types only where the compiler requires it (FR-005/SC-002) — depends on T002, T005, T006 — rewritten with proper `getModelToken`/service mocks (previously non-functional boilerplate)
- [x] T023 [P] [US3] Update success-body assertions in `src/registros/classifications/classifications.service.spec.ts` and `src/registros/classifications/classifications.controller.spec.ts` analogous to T022 — depends on T003, T007, T008
- [x] T024 [P] [US3] Update success-body assertions in `src/registros/suppliers/suppliers.service.spec.ts` and `src/registros/suppliers/suppliers.controller.spec.ts` for `createSupplier`/`getAllSuppliers` analogous to T022 — depends on T004, T009
- [x] T025 [P] [US3] Update success-body assertions in `src/registros/sellers/sellers.service.spec.ts` and `src/registros/sellers/sellers.controller.spec.ts` to expect the raw `Seller` document (not `{status, message, data}`) from `createSeller`/`getAllSellers`/`deleteSeller` (FR-005/SC-002) — depends on T010
- [x] T026 [P] [US3] Update success-body assertions in `src/registros/payment-method/payment-method.service.spec.ts` and `src/registros/payment-method/payment-method.controller.spec.ts` analogous to T025 — depends on T011
- [x] T027 [P] [US3] Update success-body assertions in `src/inventario/inventario.service.spec.ts` and `src/inventario/inventario.controller.spec.ts` for `registerProduct` analogous to T025 — depends on T012
- [~] T028 [US3] Run `yarn test:e2e` (`test/jest-e2e.json`) to exercise the `Product` → `Brand`/`Classification`/`Suppliers` cross-module reference contract end-to-end (Constitution Principle IV), confirming the `versionKey: false` schema change (T002–T004) causes no regression — **blocked by environment, not by this feature**: `test/jest-e2e.json` had the same missing `moduleNameMapper` as the unit config (fixed), but the suite then requires a live MongoDB at `local.env`'s `DATABASE_ADDRESS` (`192.168.3.61:27017`), unreachable from this sandbox. No cross-module `Product`→`Brand`/`Classification`/`Suppliers` e2e test exists yet either — `test/app.e2e-spec.ts` is still the generic Nest-CLI "Hello World" scaffold. Constitution Principle IV only says this SHOULD run "cuando sea práctico" — not practical here; run it in an environment with DB access before merging

**Checkpoint**: All three user stories are independently functional — removal, error handling, and body-shape contracts all verified.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final repo-wide checks before calling the feature done.

- [~] T029 [P] Run `yarn lint` and `yarn format` across `src/` per `CLAUDE.md`'s workflow and the constitution's Flujo de Desarrollo — `yarn format` ran clean (reformatted several touched files to match `.prettierrc`). `yarn lint` is **blocked by a pre-existing, unrelated issue**: the installed `eslint@9.39.5` requires flat-config (`eslint.config.js`) and no longer reads this repo's legacy `.eslintrc.js` at all — by explicit user decision, left out of this feature's scope (tracked separately, not fixed here)
- [x] T030 Run the full `yarn test` suite and confirm 100% green, comparing against the T001 baseline (SC-004) — **14/14 suites, 54/54 tests passing** (baseline was 2/14; the 12 newly-passing suites needed both the `moduleNameMapper` fix and real DI mocks, by explicit user decision)
- [~] T031 Execute every step of `quickstart.md` against a running `yarn start:local` instance and confirm each endpoint's response matches its row in `contracts/response-contracts.md` — **blocked by environment**: booting the app connects to Mongoose/`DATABASE_ADDRESS` (same unreachable `192.168.3.61` host as T028) before the server can serve requests; not executable from this sandbox. Run manually against a reachable MongoDB before merging

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately.
- **Foundational (Phase 2)**: Depends on Setup. Blocks all Grupo A work in User Story 1/3 (Brand/Classification/Suppliers schemas).
- **User Story 1 (Phase 3)**: Depends on Foundational. This is the central change — spec.md's own "Why this priority" states "sin esto no hay nada que validar en las demás historias."
- **User Story 2 (Phase 4)**: Depends on User Story 1's Grupo B service changes (T010–T012 must already throw a real `Error` for the new `try/catch` in T015–T017 to have something meaningful to catch).
- **User Story 3 (Phase 5)**: Depends on User Story 1 (the body-shape change it verifies was made in Phase 3); independent of User Story 2 (no shared files).
- **Polish (Phase 6)**: Depends on User Stories 1–3 being complete.

### User Story Dependencies

- **User Story 1 (P1)**: No dependency on US2/US3 — can be delivered alone as the MVP.
- **User Story 2 (P2)**: Depends on US1 (needs T010–T012's thrown errors to catch); independent of US3.
- **User Story 3 (P3)**: Depends on US1 (verifies the body shape US1 produced); independent of US2 — **US2 and US3 can proceed in parallel** once US1 is done.

### Parallel Opportunities

- T002, T003, T004 (Foundational) — different schema files.
- T005–T012 (User Story 1 implementation) — 8 different files, no interdependencies; all parallelizable.
- T015, T016, T017 (User Story 2 controllers) — different files.
- T021 (User Story 2 regression check) — independent of T015–T020.
- T022–T027 (User Story 3 spec updates) — 6 different spec-file pairs, all parallelizable.
- Once User Story 1 (Phase 3) is complete, User Story 2 (Phase 4) and User Story 3 (Phase 5) can be staffed and run in parallel.

---

## Parallel Example: User Story 1

```bash
# After Phase 2 (Foundational) completes, launch all of User Story 1's file edits together:
Task: "Remove BrandResponse import in src/registros/brands/brands.service.ts"
Task: "Remove BrandResponse import in src/registros/brands/brands.controller.ts"
Task: "Remove ClassificationResponse import in src/registros/classifications/classifications.service.ts"
Task: "Remove ClassificationResponse import in src/registros/classifications/classifications.controller.ts"
Task: "Remove SuppliersResponse import in src/registros/suppliers/suppliers.service.ts"
Task: "Remove GenericResponse/SellerResponse wrapper in src/registros/sellers/sellers.service.ts"
Task: "Remove GenericResponse/PaymentMethodResponse wrapper in src/registros/payment-method/payment-method.service.ts"
Task: "Remove InventoryResponse wrapper in src/inventario/inventario.service.ts"
# Then, once all 8 are done: delete src/shared/response/ (T013) and verify (T014)
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (baseline).
2. Complete Phase 2: Foundational (`versionKey: false` on the 3 Grupo A schemas).
3. Complete Phase 3: User Story 1 (remove the directory and adapt all 8 importers).
4. **STOP and VALIDATE**: `src/shared/response/` is gone, `grep -rn "@shared/response" src/` is empty, `yarn build` is clean.
5. This alone is a shippable MVP — Grupo B services already throw real `Error`s on failure (Nest's default exception filter turns any uncaught error into an HTTP 500), so nothing is left silently broken even before Phase 4 adds explicit `HttpException` handling.

### Incremental Delivery

1. Setup + Foundational → baseline + schema flag ready.
2. User Story 1 → directory removed, all importers adapted → **MVP**.
3. User Story 2 and User Story 3 → run in parallel (independent of each other) → explicit error handling and body-shape test coverage land together or separately.
4. Polish → lint/format, full `yarn test`, `quickstart.md` walkthrough.

### Parallel Team Strategy

With two developers after User Story 1 lands:

- Developer A: User Story 2 (T015–T021) — controller error handling.
- Developer B: User Story 3 (T022–T028) — body-shape test coverage + e2e.
- Both converge on Phase 6 (Polish).

---

## Phase 7: Convergence

- [x] T032 [P] Migrate `.eslintrc.js` to a flat `eslint.config.js` (porting `@typescript-eslint/recommended`, `eslint-plugin-prettier`/`eslint-config-prettier`, and the existing rule overrides for `@typescript-eslint/interface-name-prefix`, `explicit-function-return-type`, `explicit-module-boundary-types`, `no-explicit-any`) so `yarn lint` can run at all per Constitution § Flujo de Desarrollo (CRITICAL) — done: `eslint.config.js` added (uses `@typescript-eslint/eslint-plugin`'s `flat/recommended` + manual prettier wiring + `globals`, added as an explicit devDependency), `.eslintrc.js` removed. `yarn lint` now runs and is clean (0 errors) after also fixing the pre-existing unused-import/param errors it exposed in `nest-env.config.ts`, `inventario.service.ts`, and `registros.controller.ts` (dead code, zero behavior change)
- [x] T033 [P] Author an e2e test in `test/` (e.g. `test/inventario.e2e-spec.ts`) exercising the `Product` → `Brand`/`Classification`/`Suppliers` reference contract this feature's `versionKey: false` schema change touches, per plan.md Phase 5 (missing) — done: `test/inventario.e2e-spec.ts` added (creates a Brand/Classification/Suppliers doc, registers a Product referencing them via `POST /inventory/add`, asserts the ids round-trip and the body has no `{status,message,data}` wrapper). Compiles, lints, and format clean. Confirmed it fails only at the same unreachable-MongoDB step as T028/T031 (5000ms connection timeout in `beforeEach`) — not a code defect; run it once a reachable MongoDB is available
