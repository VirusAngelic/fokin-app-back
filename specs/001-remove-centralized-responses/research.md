# Research: Eliminar el patrón de respuestas centralizadas

No quedaron marcadores `NEEDS CLARIFICATION` en el Technical Context del
plan: el stack es fijo (ver `CLAUDE.md` y la Constitución) y la sesión de
`/speckit-clarify` del 2026-10-09 ya resolvió, mediante inspección directa
del código, las dos preguntas que de otro modo habrían bloqueado el diseño
(si el cuerpo de respuesta cambia, y cómo debe manejarse el error donde hoy
no hay `try/catch`). Este documento consolida esas decisiones como el output
formal de la Fase 0.

## Decisión 1 — Tratar los 6 módulos afectados en dos grupos, no de forma uniforme

- **Decision**: Dividir los módulos en Grupo A (`brands`, `classifications`,
  `suppliers` — el tipo de `@shared/response` era una anotación TypeScript
  sin efecto en tiempo de ejecución) y Grupo B (`sellers`, `payment-method`,
  registro de producto de `inventario` — el tipo extendía `GenericResponse` y
  se construía en tiempo de ejecución, envolviendo el resultado en
  `{status, message, data}`).
- **Rationale**: Confirmado leyendo `brands.service.ts`/`brands.controller.ts`
  /`main.ts` (sin mapeo, sin `ClassSerializerInterceptor`, sin `@Exclude`/
  `@Expose`) para el Grupo A, y `sellers.service.ts`/`payment-method.service.ts`
  /`inventario.service.ts#registerProduct` (que hacen `new SellerResponse()`
  / `new PaymentMethodResponse()` / `new InventoryResponse()` y asignan
  `.status`/`.message`/`.data`) para el Grupo B. Tratar ambos grupos igual
  llevaría a un error: o se deja el wrapper real del Grupo B sin eliminar, o
  se introduce un cambio de forma inexistente en el Grupo A.
- **Alternatives considered**:
  - Tratar todo como "solo tipos, sin efecto" — rechazado: deja intacto el
    wrapper `{status, message, data}` del Grupo B, contradiciendo la petición
    explícita del usuario de que las respuestas ya no sigan ese patrón.
  - Tratar todo como "wrapper real a remover con mapeo" — rechazado: en el
    Grupo A no hay wrapper que remover; introducir un mapeo ahí sería trabajo
    e intermediarios innecesarios que la propia funcionalidad busca eliminar.

## Decisión 2 — Excluir `__v` en el Grupo A vía `versionKey: false` a nivel de esquema

- **Decision**: Agregar `@Schema({ versionKey: false })` a `Brand`,
  `Classification` y `Suppliers` (en lugar de repetir `.select('-__v')` por
  método).
- **Rationale**: Los tres esquemas no usan `timestamps`, así que `__v` es el
  único campo que Mongoose agrega y que los tipos antiguos (`BrandResponse`,
  `ClassificationResponse`, `SuppliersResponse`) no declaraban. `.create()`
  no acepta una proyección, así que un enfoque por-consulta (`.select('-__v')`,
  ya usado hoy solo en los métodos `getAll*`) no puede cubrir la creación.
  `versionKey: false` a nivel de esquema cubre creación, obtención y
  eliminación de forma uniforme con un cambio de una línea por esquema, tal
  como exige FR-003/FR-005 para este grupo.
- **Alternatives considered**:
  - Mantener `.select('-__v')` solo en los métodos `getAll*` que ya lo usan —
    rechazado: no cubre `create`/`delete`, deja la exclusión inconsistente
    entre métodos del mismo módulo (lo que la clarificación pidió evitar).
  - Excluir `__v` manualmente en cada método de servicio (p. ej.
    `doc.toObject({ versionKey: false })` o `delete doc.__v`) — rechazado:
    multiplica los puntos de cambio y el riesgo de desincronización frente a
    una sola bandera de esquema.

## Decisión 3 — El Grupo B lanza un error real en el caso "no encontrado/falló", el controlador lo traduce a `HttpException`

- **Decision**: En `sellers.service.ts`, `payment-method.service.ts` e
  `inventario.service.ts#registerProduct`, quitar la construcción de
  `GenericResponse`/subclases y devolver el resultado de la operación de
  Mongoose directamente; cuando ese resultado señala fallo (p. ej.
  `findByIdAndDelete` resuelve a `null` porque el id no existe), el método de
  servicio lanza un `Error` en lugar de construir un cuerpo con
  `status: 500`. `SellersController`, `PaymentMethodController` y el endpoint
  de registro de producto de `InventoryController` agregan el mismo patrón
  `try/catch` → `HttpException` con un `HttpStatus` apropiado que ya usa
  `SuppliersController`, convirtiendo ese `Error` en una respuesta de error
  HTTP real.
- **Rationale**: Es exactamente lo que pide FR-004/SC-005: la señal de error
  pasa de un campo dentro de un cuerpo 200/201 a un código de estado HTTP
  real. Mantiene la responsabilidad de "qué cuenta como error de dominio" en
  el servicio (igual que en los demás módulos) y la de "traducir ese error a
  HTTP" en el controlador (Principio II de la constitución).
- **Alternatives considered**:
  - Que el controlador inspeccione el resultado crudo (`null`) y decida el
    `HttpException` — rechazado: movería conocimiento de dominio ("`null`
    significa no encontrado") al controlador, inconsistente con cómo está
    repartida la responsabilidad en el resto del código base.
  - Conservar el campo `status` dentro del cuerpo como señal adicional —
    rechazado explícitamente por la respuesta de clarificación: el cuerpo
    debe ser el resultado directo de la operación, sin envoltorio.

## Decisión 4 — Eliminación completa en un solo cambio, sin deprecación escalonada

- **Decision**: Borrar `src/shared/response/` (8 archivos) y actualizar sus 8
  importadores en el mismo cambio, sin marcar las clases como `@deprecated`
  primero.
- **Rationale**: FR-001/FR-002 exigen cero referencias restantes; una vez
  actualizados los 8 importadores no queda ningún consumidor del directorio,
  por lo que no hay beneficio en escalonar la eliminación.
- **Alternatives considered**: Deprecar y eliminar en una iteración
  posterior — rechazado: la petición del usuario y FR-001 piden la
  eliminación ahora, no una migración gradual.

## Decisión 5 — `HttpStatus.INTERNAL_SERVER_ERROR` para los tres `catch` nuevos

- **Decision**: Los nuevos bloques `try/catch` de `SellersController`,
  `PaymentMethodController` y el registro de producto de `InventoryController`
  relanzan con `HttpStatus.INTERNAL_SERVER_ERROR`, igual que el único
  precedente existente (`SuppliersController.addSuppliers`).
- **Rationale**: FR-004 exige "un `HttpStatus` apropiado... exactamente como
  ya lo hacía `SuppliersController`"; el único precedente en el código base
  usa `INTERNAL_SERVER_ERROR` para cualquier fallo de la capa de servicio.
  Introducir códigos más específicos (p. ej. `404` cuando `findByIdAndDelete`
  resuelve a `null`) sería una decisión de producto nueva, no pedida por el
  usuario ni respaldada por un precedente en el código.
- **Alternatives considered**: `HttpStatus.NOT_FOUND` para eliminaciones de
  un id inexistente — rechazado por ahora: más correcto en términos REST,
  pero expande el alcance más allá de "igual que `SuppliersController`"; se
  deja como posible mejora futura fuera de esta funcionalidad.

**Output**: Sin `NEEDS CLARIFICATION` pendientes. Las cinco decisiones
anteriores alimentan directamente `data-model.md`, `contracts/response-contracts.md`
y `quickstart.md`.
