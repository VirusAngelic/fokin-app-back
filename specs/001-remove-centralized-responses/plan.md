# Implementation Plan: Eliminar el patrón de respuestas centralizadas

**Branch**: `001-remove-centralized-responses` | **Date**: 2026-10-09 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-remove-centralized-responses/spec.md`

## Summary

Eliminar por completo `src/shared/response/` (8 archivos: `brand.response.ts`,
`classification.response.ts`, `generic-response.ts`, `index.ts`,
`inventory-response.ts`, `payment-method.response.ts`, `seller.response.ts`,
`suppliers.response.ts`) y sus 8 importadores (`brands.service.ts`,
`brands.controller.ts`, `classifications.service.ts`,
`classifications.controller.ts`, `suppliers.service.ts`, `sellers.service.ts`,
`payment-method.service.ts`, `inventario.service.ts`). La inspección de código
hecha durante `/speckit-clarify` mostró que estas clases se dividen en dos
grupos con efecto real muy distinto:

- **Grupo A — anotación de tipo sin efecto en tiempo de ejecución**
  (`BrandResponse`, `ClassificationResponse`, `SuppliersResponse`): se
  eliminan sin tocar el comportamiento, salvo excluir de forma consistente el
  campo `__v` que Mongoose agrega pero el tipo antiguo no declaraba.
- **Grupo B — wrapper real construido en tiempo de ejecución**
  (`GenericResponse` y sus subclases `SellerResponse`, `PaymentMethodResponse`,
  `InventoryResponse`, usadas por `sellers`, `payment-method` y el registro de
  producto de `inventario`): se elimina la construcción `{status, message,
  data}` y se devuelve el resultado directo de la operación de Mongoose; como
  estos tres controladores no tenían ningún `try/catch`, se les agrega el
  patrón `try/catch` → `HttpException` que ya usa `SuppliersController`, para
  no perder la señal de error que antes viajaba (incorrectamente) dentro del
  cuerpo como `status: 500`.

## Technical Context

**Language/Version**: TypeScript 5.8 (NestJS 11, Node.js per `@types/node ^24`; sin pin de `engines` en `package.json`)

**Primary Dependencies**: `@nestjs/common`/`@nestjs/core` 11 (adaptador `@nestjs/platform-fastify`), `@nestjs/mongoose` 11 + `mongoose` 8, `class-validator` 0.14. Ninguna dependencia nueva requerida por esta funcionalidad.

**Storage**: MongoDB vía Mongoose (sin cambios de esquema salvo `versionKey: false` en `Brand`/`Classification`/`Suppliers`, ver `research.md`)

**Testing**: Jest 30 + `ts-jest` (`rootDir: src`, `*.spec.ts`), ejecutado con `yarn test` / `npx jest <archivo>` / `npx jest -t "<nombre>"`; `yarn test:e2e` disponible vía `test/jest-e2e.json`

**Target Platform**: Servidor Node.js (imagen Docker con `NODE_ENV=release` y `release.env`, ver `Dockerfile`)

**Project Type**: Backend único (NestJS, sin frontend en este repositorio) — Opción 1 (proyecto único) del layout estándar

**Performance Goals**: N/A — refactor interno de tipado/forma de respuesta, sin requisitos de rendimiento nuevos

**Constraints**: Debe preservar los códigos de estado HTTP de error ya existentes en `suppliers`/`inventario` (fuera del registro de producto); no debe reintroducir un directorio de tipos de respuesta compartido; debe conservar el alias `@shared/*`; cero dependencias nuevas; cero cambios de estructura de módulo (Principio I de la constitución)

**Scale/Scope**: 8 archivos a eliminar en `src/shared/response/`; 8 archivos importadores a modificar en 6 módulos de funcionalidad (`brands`, `classifications`, `suppliers`, `sellers`, `payment-method`, `inventario`); 3 controladores ganan manejo de errores que hoy no tienen (`sellers`, `payment-method`, `inventario`)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Evaluación | Resultado |
|---|---|---|
| I. Estructura de Módulos por Funcionalidad | No se crean/mueven módulos, controladores, servicios, `dto/` ni `schema/`; solo se edita el cuerpo de métodos existentes y se elimina un directorio compartido ajeno a esta estructura. | PASS |
| II. Manejo Consistente de Errores en Controladores | Este plan **corrige** una violación preexistente: `SellersController`, `PaymentMethodController` y el registro de producto de `InventoryController` no capturaban errores de servicio. Se les agrega el mismo patrón `try/catch` → `HttpException` que ya usa `SuppliersController`. | PASS (remedia incumplimiento existente) |
| III. Configuración Dirigida por Variables de Entorno | No se toca configuración de entorno. | PASS (N/A) |
| IV. Cobertura de Pruebas para la Lógica de Negocio | Las specs de `sellers`/`payment-method`/`inventario` (registro de producto) se actualizan junto con el cambio de comportamiento (FR-006); las de `brands`/`classifications`/`suppliers` se mantienen verdes solo con ajustes de import/tipo. Ver `quickstart.md` para validación manual. | PASS |

No hay violaciones que requieran `Complexity Tracking`.

**Re-chequeo post-diseño (tras Fase 1)**: `data-model.md` (solo agrega
`versionKey: false`, sin nuevas entidades ni módulos) y
`contracts/response-contracts.md` (documenta contratos de endpoints
existentes, no crea ninguno nuevo) no introducen violaciones adicionales a
las evaluadas arriba. Gate sigue en PASS.

## Project Structure

### Documentation (this feature)

```text
specs/001-remove-centralized-responses/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md         # Phase 1 output (/speckit-plan command)
├── quickstart.md         # Phase 1 output (/speckit-plan command)
├── contracts/             # Phase 1 output (/speckit-plan command)
│   └── response-contracts.md
├── checklists/
│   └── requirements.md
└── tasks.md              # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
# Opción 1: proyecto único (NestJS backend) — ya existente, sin reestructurar
src/
├── shared/
│   └── response/                         # ELIMINAR por completo (8 archivos)
├── registros/
│   ├── brands/
│   │   ├── brands.service.ts             # editar: quitar import, devolver resultado directo + excluir __v
│   │   ├── brands.controller.ts          # editar: quitar import/anotación de tipo
│   │   └── brands.*.spec.ts              # editar solo si el compilador lo exige
│   ├── classifications/
│   │   ├── classifications.service.ts    # editar: igual que brands
│   │   ├── classifications.controller.ts # editar: igual que brands
│   │   └── classifications.*.spec.ts     # editar solo si el compilador lo exige
│   ├── suppliers/
│   │   ├── suppliers.service.ts          # editar: quitar import, excluir __v en createSupplier
│   │   └── suppliers.*.spec.ts           # editar solo si el compilador lo exige
│   ├── sellers/
│   │   ├── sellers.service.ts            # editar: quitar wrapper GenericResponse, lanzar error en caso "not found"
│   │   ├── sellers.controller.ts         # editar: agregar try/catch → HttpException
│   │   └── sellers.*.spec.ts             # editar aserciones de cuerpo/errores (FR-006)
│   └── payment-method/
│       ├── payment-method.service.ts     # editar: igual que sellers
│       ├── payment-method.controller.ts  # editar: agregar try/catch → HttpException
│       └── payment-method.*.spec.ts      # editar aserciones de cuerpo/errores (FR-006)
└── inventario/
    ├── inventario.service.ts             # editar: registerProduct sin wrapper InventoryResponse
    ├── inventario.controller.ts          # editar: registerProduct con try/catch → HttpException
    └── inventario.*.spec.ts              # editar aserciones de cuerpo/errores del registro de producto (FR-006)
```

**Structure Decision**: Proyecto único existente (NestJS + Mongoose, sin
frontend). No se añade ni mueve ningún módulo/directorio nuevo bajo
`registros/` o `inventario/`; el único directorio que desaparece es
`src/shared/response/`. Todos los cambios ocurren dentro de archivos que ya
siguen la convención de la constitución (Principio I).

## Complexity Tracking

*Sin violaciones de la Constitution Check; sección no aplicable.*
