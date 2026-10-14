# Response Contracts: Eliminar el patrón de respuestas centralizadas

Este documento es el contrato de la funcionalidad: para cada endpoint
afectado, define el cuerpo de respuesta exitosa y de error **antes** y
**después** del cambio. `tasks.md`/la implementación deben hacer que el
cuerpo "después" sea exactamente el descrito aquí; `quickstart.md` referencia
estas tablas para la validación manual.

Convención de las tablas: `Doc` = el documento Mongoose tal cual lo serializa
Fastify (incluye todos los `@Prop()` del esquema más `_id`, y `__v` salvo que
se indique excluido).

## Grupo A — sin wrapper real, solo deja de anotarse contra `@shared/response`

Aplica a `brands`, `classifications`, `suppliers`. Única diferencia de
cuerpo: `__v` se excluye de forma consistente (Decisión 2 de `research.md`).

| Endpoint | Antes (éxito) | Después (éxito) | Error |
|---|---|---|---|
| `POST /brands/add` | `Doc` de `Brand` **con** `__v` | `Doc` de `Brand` **sin** `__v` | Sin cambio (no hay `try/catch` en `BrandsController` hoy; fuera de alcance de esta funcionalidad) |
| `GET /brands` | `Doc[]` de `Brand` ya **sin** `__v` (`find({}, '-__v')`) | Igual — sin cambio observable | N/A |
| `DELETE /brands/delete?id=` | `Doc` de `Brand` eliminado **con** `__v` | `Doc` de `Brand` eliminado **sin** `__v` | Sin cambio |
| `POST /classifications/add` | `Doc` de `Classification` **con** `__v` | `Doc` de `Classification` **sin** `__v` | Sin cambio |
| `GET /classifications` | `Doc[]` ya **sin** `__v` | Igual — sin cambio observable | N/A |
| `DELETE /classifications/delete?id=` | `Doc` eliminado **con** `__v` | `Doc` eliminado **sin** `__v` | Sin cambio |
| `POST /suppliers/add` | `Doc` de `Suppliers` **con** `__v` | `Doc` de `Suppliers` **sin** `__v` | **Sin cambio** — `SuppliersController.addSuppliers` ya tiene `try/catch` → `HttpException(INTERNAL_SERVER_ERROR)`; se conserva (User Story 2 / FR-004) |
| `GET /suppliers` | `Doc[]` ya **sin** `__v` | Igual — sin cambio observable | N/A |
| `DELETE /suppliers/delete?id=` | `string` (`supplier.id`) — no usa `SuppliersResponse` | Sin cambio (fuera de alcance: no importa `@shared/response`) | Sin cambio |

## Grupo B — se quita el wrapper `GenericResponse`, cuerpo pasa a ser el resultado directo

Aplica a `sellers`, `payment-method`, y el registro de producto (`POST`) de
`inventario`. Estos tres controladores **no tienen `try/catch` hoy**; lo
ganan en esta funcionalidad (Decisión 3 y 5 de `research.md`: siempre
`HttpStatus.INTERNAL_SERVER_ERROR`, igual que `SuppliersController`).

| Endpoint | Antes (éxito) | Después (éxito) | Antes (error) | Después (error) |
|---|---|---|---|---|
| `POST /sellers/add` | `{status:201, message:'Seller created successfully', data: <id string>}` | `Doc` completo de `Seller` creado (no solo el id) | HTTP 201 con `{status:500, message:'Error creating seller', data:null}` en el cuerpo | HTTP `500` real vía `HttpException` |
| `GET /sellers` | `{status:200, message:'Sellers obtained successfully', data: Doc[]}` | `Doc[]` de `Seller` directamente | *(camino de error no alcanzable: `find()` nunca resuelve `null`)* | *(sin cambio funcional; se preserva el mismo comportamiento)* |
| `DELETE /sellers/delete?id=` | `{status:200, message:'Seller deleted successfully', data:null, _sellerName:<id>}` en éxito; `{status:500, message:'Error deleting seller', data:null, _sellerName:<id>}` si `id` no existe | `Doc` de `Seller` eliminado | HTTP 200 con `status:500` en el cuerpo si `id` no existe | HTTP `500` real vía `HttpException` si `id` no existe |
| `POST /payment-method/add` | `{status:201, message:'Created payment method successfully', data: <id string>}` | `Doc` completo de `PaymentMethod` creado (no solo el id) | HTTP 201 con `status:500` en el cuerpo | HTTP `500` real vía `HttpException` |
| `GET /payment-method` | `{status:200, message:'Payment methods obtained successfully', data: Doc[]}` | `Doc[]` de `PaymentMethod` directamente | *(no alcanzable)* | *(sin cambio funcional)* |
| `DELETE /payment-method/delete?id=` | **Defecto preexistente**: en éxito no se asigna `status`/`message`/`data`, el cuerpo real es `{}`; en error, `{status:500, message:'Error deleting payment method', data:null}` | `Doc` de `PaymentMethod` eliminado (corrige el defecto preexistente como efecto colateral de quitar el wrapper) | HTTP 200 con `status:500` en el cuerpo si `id` no existe | HTTP `500` real vía `HttpException` si `id` no existe |
| `POST /inventory/add` | `{status:201, message:'Product created successfully', data: <id string>}` | `Doc` completo de `Product` creado (no solo el id) | HTTP 201 con `status:500` en el cuerpo | HTTP `500` real vía `HttpException` |

## Endpoints fuera de alcance (no importan `@shared/response`)

`GET /inventory`, `GET /inventory/:id`, `PATCH /inventory/:id`,
`DELETE /inventory/:id`, `POST /inventory/:id/generateQrCode` — sin cambios;
ya devuelven el resultado de Mongoose (o un stub de texto) sin pasar por
`InventoryResponse`.
