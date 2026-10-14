# Data Model: Eliminar el patrón de respuestas centralizadas

Esta funcionalidad no introduce entidades de dominio nuevas. Las entidades
persistentes (esquemas de Mongoose) ya existen y permanecen con sus campos
actuales; el único cambio estructural es una bandera de esquema en el Grupo A
(ver Decisión 2 de `research.md`). Lo que sí cambia es el **tipo de retorno**
de los métodos de servicio/controlador afectados, que deja de anotarse contra
una clase de `src/shared/response/` y pasa a ser el tipo que ya infiere el
compilador a partir de la operación de Mongoose (`Model`/`HydratedDocument`).

## Entidades persistentes (sin cambios de campos)

| Entidad | Esquema | Campos declarados | Cambio en este plan |
|---|---|---|---|
| `Brand` | `src/registros/brands/schema/brand.schema.ts` | `name`, `description`, `sub_brand` (+ `_id`, `__v` de Mongoose) | Agregar `versionKey: false` al `@Schema()` |
| `Classification` | `src/registros/classifications/schema/classification.schema.ts` | `name`, `description`, `properties: Map<string,string>` (+ `_id`, `__v`) | Agregar `versionKey: false` al `@Schema()` |
| `Suppliers` | `src/registros/suppliers/schema/suppliers.schema.ts` | `name`, `address`, `phoneNumbers: PhoneNumbers[]` (+ `_id`, `__v`) | Agregar `versionKey: false` al `@Schema()` |
| `Seller` | `src/registros/sellers/schema/seller.schema.ts` | `nombre`, `apellido_paterno`, `apellido_materno`, `telefono`, `curp` (+ `_id`, `__v`) | Ninguno — Grupo B devuelve el documento completo tal cual |
| `PaymentMethod` | `src/registros/payment-method/schema/payment-method.schema.ts` | `name`, `description` (+ `_id`, `__v`) | Ninguno — Grupo B |
| `Product` | `src/inventario/schema/product.schema.ts` | `name`, `properties: Map<string,any>`, `brand: ObjectId→Brand`, `classification: ObjectId→Classification`, `supplier: ObjectId→Suppliers`, `qrcode: Buffer` (+ `_id`, `__v`) | Ninguno en el registro de producto (Grupo B); sin cambios en el resto del módulo |

Ninguna de estas entidades usa `timestamps`, por lo que `__v` es el único
campo "no declarado" que el Grupo A necesita excluir (ver Decisión 2).

## Tipos de retorno eliminados (antes vs. después)

| Clase eliminada | Usada por | Tipo de retorno antes | Tipo de retorno después |
|---|---|---|---|
| `BrandResponse` | `BrandsService`/`BrandsController` | `Promise<BrandResponse>` / `Promise<BrandResponse[]>` | Inferido del `Model<BrandDocument>` (`Promise<BrandDocument>` / `Promise<BrandDocument[]>`), con `__v` excluido por `versionKey: false` |
| `ClassificationResponse` | `ClassificationsService`/`ClassificationsController` | `Promise<ClassificationResponse>` / `[]` | Inferido del `Model<ClassificationDocument>`, con `__v` excluido |
| `SuppliersResponse` (+ `PhoneNumbers`) | `SuppliersService` | `Promise<SuppliersResponse>` / `[]` | Inferido del `Model<SuppliersDocument>`, con `__v` excluido |
| `GenericResponse` | Solo extendida por las tres siguientes (sin importador propio) | N/A | Eliminada, sin reemplazo |
| `SellerResponse` | `SellersService` | `Promise<SellerResponse>` (wrapper `{status, message, data}`) | Inferido del `Model<SellerDocument>` (documento crudo o `null` → error) |
| `PaymentMethodResponse` | `PaymentMethodService` | Implícito (`bodyResponse` sin anotar, wrapper `{status, message, data}`) | Inferido del `Model<PaymentMethodDocument>` |
| `InventoryResponse` | `InventarioService#registerProduct` | `InventoryResponse` (wrapper `{status, message, data}`) | Inferido del `Model<ProductDocument>` |

## Reglas de validación (sin cambios)

Los DTOs de `class-validator` (`AddBrandDto`, `AddClassificationDto`,
`AddSupplierDto`, `AddSellerDto`, `AddPaymentMethodDto`, `ProductDto`) no
forman parte de `src/shared/response/` y no se modifican; siguen validando
la solicitud de entrada exactamente igual que antes.

## Transiciones de estado

No aplica — esta funcionalidad no introduce ni modifica máquinas de estado;
es un cambio de forma de retorno/tipado sobre operaciones CRUD ya existentes.
