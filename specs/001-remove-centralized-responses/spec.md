# Feature Specification: Eliminar el patrón de respuestas centralizadas

**Feature Branch**: `001-remove-centralized-responses`

**Created**: 2026-10-06

**Status**: Draft

**Input**: User description: "Elimina las respuestas centralizadas como aquello de todo lo definido y sus referencias en @src/shared/response\ . Las respuestas de la API ya no seguiran ese patron unicamente manteniendo el manejo consistente de errores y las respuestas directas de los resultados"

## Clarifications

### Session 2026-10-09

- Q: User Story 3 dice que el cuerpo de las respuestas exitosas debe "cambiar" porque se elimina un wrapper, pero FR-005/SC-002/Assumptions decían que debía permanecer idéntico. ¿Cuál es la intención correcta? → A: El cambio es intencional: para los endpoints que hoy construyen en tiempo de ejecución un wrapper `{status, message, data}` (vía `GenericResponse`/`SellerResponse`/`PaymentMethodResponse`/`InventoryResponse`), el cuerpo de la respuesta debe cambiar a partir de esta funcionalidad, devolviendo el resultado directo de la operación de Mongoose. Los endpoints cuyos tipos de `@shared/response` eran únicamente anotaciones de TypeScript sin efecto en tiempo de ejecución (Brand, Classification, Suppliers) no deben cambiar su cuerpo de respuesta.
- Q: Dado que los tipos puramente de anotación no imponían ninguna restricción en tiempo de ejecución, ¿qué cambio específico de forma debe introducir esta funcionalidad en esos cuerpos de respuesta? → A: Los métodos de servicio deben moldear activamente el valor devuelto (p. ej. `.select('-__v')`, `.lean()` o selección explícita de campos) para que el cuerpo JSON coincida exactamente con los campos que el antiguo tipo de `@shared/response` declaraba, eliminando campos como `__v` que Mongoose agrega pero el tipo antiguo no declaraba. Esto debe aplicarse de forma consistente en todos los métodos del módulo (creación, obtención y eliminación), no solo en los que ya lo hacían.
- Q: Los controladores de Sellers, PaymentMethod e Inventario (creación de producto) hoy no tienen ningún `try/catch`; su "manejo de error" es fijar `status: 500` dentro del cuerpo JSON mientras el código HTTP real permanece en 200/201. Al eliminar el wrapper `GenericResponse`, ¿cómo debe manejarse esa ruta de error? → A: Se debe agregar manejo real de errores: estos controladores deben capturar los errores de la capa de servicio y relanzarlos como `HttpException` con un `HttpStatus` apropiado, siguiendo el mismo patrón ya existente en `SuppliersController`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Eliminar las definiciones centralizadas y sus referencias (Priority: P1)

Como desarrollador que mantiene este backend, quiero que ya no exista un directorio
centralizado de tipos de respuesta (`src/shared/response/`) ni importaciones hacia él,
para que cada módulo de funcionalidad deje de depender de ese patrón y los métodos de
servicio/controlador devuelvan el resultado directamente (por ejemplo, el documento o
arreglo que retorna el `Model` de Mongoose), sin anotarlo contra un tipo definido en una
ubicación compartida.

**Why this priority**: Es la petición central de la funcionalidad; sin esto no hay nada
que validar en las demás historias.

**Independent Test**: Se puede verificar de forma independiente comprobando que (a) el
directorio `src/shared/response/` ya no existe en el repositorio, y (b) ninguna búsqueda
de texto por `@shared/response` o `from '@shared/response'` arroja resultados en `src/`.

**Acceptance Scenarios**:

1. **Given** el repositorio actual con `src/shared/response/*` y 8 archivos que lo
   importan, **When** se aplica esta funcionalidad, **Then** el directorio
   `src/shared/response/` y todos sus archivos (`brand.response.ts`,
   `classification.response.ts`, `generic-response.ts`, `index.ts`,
   `inventory-response.ts`, `payment-method.response.ts`, `seller.response.ts`,
   `suppliers.response.ts`) dejan de existir.
2. **Given** un servicio o controlador que antes importaba un tipo desde
   `@shared/response` (p. ej. `BrandsService`, `BrandsController`,
   `ClassificationsService`, `ClassificationsController`, `SuppliersService`,
   `SellersService`, `PaymentMethodService`, `InventarioService`), **When** se aplica
   esta funcionalidad, **Then** ese archivo compila y funciona sin ninguna importación
   de `@shared/response`, devolviendo el resultado de la operación directamente.

---

### User Story 2 - Conservar el manejo consistente de errores (Priority: P2)

Como consumidor de la API, quiero seguir recibiendo errores HTTP con el mismo código de
estado y formato que antes, para que esta refactorización interna no cambie cómo mi
aplicación detecta y maneja fallos.

**Why this priority**: El usuario fue explícito en que el manejo de errores existente
(captura y relanzamiento como `HttpException` con un `HttpStatus` apropiado) debe
mantenerse intacto; es una restricción de la petición, no una consecuencia automática
de eliminar los tipos de respuesta.

**Independent Test**: Se puede probar de forma independiente ejecutando las pruebas
unitarias existentes de controladores que cubren rutas de error (p. ej.
`suppliers.controller`, `inventario.controller`) y confirmando que siguen en verde sin
modificar sus expectativas de código de estado o excepción.

**Acceptance Scenarios**:

1. **Given** un endpoint que antes de esta funcionalidad capturaba un error de la capa
   de servicio y lo relanzaba como `HttpException`, **When** ocurre el mismo error
   después de aplicar esta funcionalidad, **Then** el endpoint sigue respondiendo con el
   mismo `HttpStatus` y estructura de error que antes.

---

### User Story 3 - El cuerpo de las respuestas exitosas cambia solo donde hoy existe un wrapper en tiempo de ejecución (Priority: P3)

Como consumidor de la API, quiero que el cuerpo de las respuestas exitosas cambie
únicamente en los endpoints donde hoy se construye en tiempo de ejecución un wrapper
`{status, message, data}` (vía `GenericResponse` y sus subclases `SellerResponse`,
`PaymentMethodResponse`, `InventoryResponse`), recibiendo en su lugar el resultado directo
de la operación de Mongoose; en los endpoints donde el tipo de `@shared/response` era
únicamente una anotación de TypeScript sin efecto en tiempo de ejecución (Brand,
Classification, Suppliers), quiero que el cuerpo permanezca con los mismos campos y
valores que antes, salvo por la eliminación consistente de campos propios de Mongoose
(p. ej. `__v`) que el tipo antiguo no declaraba.

**Why this priority**: Se busca eliminar el wrapper real que hoy envuelve los resultados
de `sellers`, `payment-method` e `inventario` (registro de producto) en un objeto
`{status, message, data}` construido a mano, para ofrecer el resultado directo del
modelo; los endpoints cuyo tipo de `@shared/response` nunca tuvo efecto en tiempo de
ejecución no deben sufrir un cambio de forma equivalente.

**Independent Test**: Se puede probar de forma independiente comparando, para una misma
petición de ejemplo por cada endpoint afectado, el cuerpo de la respuesta antes y después
de aplicar la funcionalidad: los endpoints de `sellers`, `payment-method` y la creación de
producto en `inventario` deben mostrar un cuerpo distinto (sin el wrapper
`{status, message, data}`), mientras que los de `brands`, `classifications` y `suppliers`
deben mostrar el mismo cuerpo salvo por la ausencia de campos no declarados como `__v`.

**Acceptance Scenarios**:

1. **Given** una petición exitosa a `POST /sellers/add`, `GET /sellers`,
   `DELETE /sellers/delete`, los endpoints equivalentes de `payment-method`, o el
   registro de producto en `inventario` (todos construidos hoy sobre `GenericResponse`),
   **When** se aplica esta funcionalidad, **Then** el cuerpo de la respuesta deja de
   contener el wrapper `{status, message, data}` y contiene en su lugar el resultado
   directo de la operación de Mongoose.
2. **Given** una petición exitosa a un endpoint de `brands`, `classifications` o
   `suppliers` (cuyo tipo de `@shared/response` era únicamente una anotación de
   TypeScript), **When** se aplica esta funcionalidad, **Then** el cuerpo de la respuesta
   contiene los mismos campos y valores que antes, con la excepción de campos propios de
   Mongoose no declarados en el tipo antiguo (p. ej. `__v`), que ahora se excluyen de
   forma consistente en creación, obtención y eliminación.

### Edge Cases

- ¿Qué pasa con `GenericResponse` (definida en `generic-response.ts`), que actualmente no
  es importada por ningún otro archivo del repositorio? Debe eliminarse junto con el
  resto, ya que es parte de "todo lo definido" en `src/shared/response/`.
- ¿Qué pasa si algún módulo de funcionalidad necesita seguir anotando un tipo de retorno
  explícito tras eliminar el tipo compartido? El método debe dejar que el compilador
  infiera el tipo a partir del valor devuelto por el `Model` de Mongoose (o anotarlo con
  un tipo local al propio archivo de servicio/controlador), sin reintroducir una
  ubicación compartida equivalente.
- ¿Qué pasa con el alias de ruta `@shared/*` en `tsconfig.json`? Se conserva, ya que
  puede seguir usándose para otro contenido bajo `src/shared/` que no sea de respuestas;
  esta funcionalidad solo elimina el subdirectorio `response/` y sus referencias.
- ¿Qué pasa con los endpoints de `sellers`, `payment-method` y el registro de producto de
  `inventario`, cuyos controladores hoy no capturan ningún error (el único "manejo de
  error" es fijar `status: 500` dentro del cuerpo JSON mientras el código HTTP real sigue
  siendo 200/201)? Al eliminar el wrapper `GenericResponse`, estos controladores deben
  agregar el mismo patrón de `try/catch` → `HttpException` que ya usa
  `SuppliersController`, para no perder la señal de error que antes viajaba (de forma
  incorrecta) dentro del cuerpo.
- ¿Qué pasa con los campos que Mongoose agrega pero que el tipo antiguo de
  `@shared/response` no declaraba (p. ej. `__v`)? Deben excluirse de forma consistente en
  todos los métodos del módulo (creación, obtención y eliminación) usando el mecanismo que
  ya usan algunos métodos (`.select('-__v')`/segundo argumento de `find`), aplicándolo
  también donde falta hoy.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema NO DEBE contener el directorio `src/shared/response/` ni
  ninguno de sus archivos actuales tras aplicar esta funcionalidad.
- **FR-002**: Ningún archivo bajo `src/` DEBE importar desde `@shared/response` (ni de
  ninguna ruta relativa equivalente a ese directorio) tras aplicar esta funcionalidad.
- **FR-003**: Los métodos de servicio y controlador que antes devolvían un valor tipado
  contra una clase de `@shared/response` DEBEN adaptarse al resultado de la operación
  subyacente de Mongoose:
  - Para los endpoints donde la clase de `@shared/response` era únicamente una anotación
    de TypeScript sin efecto en tiempo de ejecución (Brand, Classification, Suppliers),
    el método DEBE devolver el documento/arreglo que produce la operación de Mongoose
    excluyendo de forma consistente los campos que esa operación agrega pero que el tipo
    antiguo no declaraba (p. ej. `__v`), en creación, obtención y eliminación.
  - Para los endpoints donde la clase de `@shared/response` extendía `GenericResponse` y
    se construía en tiempo de ejecución (`SellerResponse`, `PaymentMethodResponse`,
    `InventoryResponse`), el método DEBE eliminar esa construcción y devolver
    directamente el resultado de la operación de Mongoose, sin envolverlo en
    `{status, message, data}` ni en ningún otro tipo centralizado nuevo.
- **FR-004**: Los controladores DEBEN capturar errores de la capa de servicio y
  relanzarlos como `HttpException` con un `HttpStatus` apropiado, exactamente como ya lo
  hacía `SuppliersController` antes de esta funcionalidad. `SellersController`,
  `PaymentMethodController` y el endpoint de registro de producto de
  `InventarioController` — que hoy no capturan ningún error y señalizaban las fallas
  únicamente con un campo `status: 500` dentro del cuerpo JSON — DEBEN incorporar este
  mismo patrón de `try/catch` → `HttpException` al eliminar el wrapper `GenericResponse`,
  de forma que la señal de error pase a ser un código de estado HTTP real.
- **FR-005**: El cuerpo de las respuestas HTTP exitosas DEBE cambiar únicamente donde hoy
  existe un wrapper construido en tiempo de ejecución (`GenericResponse` y sus subclases
  `SellerResponse`, `PaymentMethodResponse`, `InventoryResponse`): en esos casos
  (`sellers`, `payment-method`, registro de producto de `inventario`), el cuerpo pasa a
  ser el resultado directo de la operación de Mongoose en lugar del objeto
  `{status, message, data}`. En los endpoints cuyo tipo de `@shared/response` era
  únicamente una anotación de TypeScript (`brands`, `classifications`, `suppliers`), el
  cuerpo DEBE mantener los mismos campos y valores que antes, salvo la exclusión
  consistente de campos de Mongoose no declarados en el tipo antiguo (p. ej. `__v`).
- **FR-006**: Las pruebas unitarias existentes (`*.spec.ts`) que cubren los
  servicios/controladores afectados DEBEN seguir pasando tras eliminar las referencias a
  `@shared/response`. Para `brands`, `classifications` y `suppliers` (sin wrapper en
  tiempo de ejecución), las pruebas solo deben actualizarse en sus imports/tipos si el
  compilador lo exige, no en sus aserciones de comportamiento. Para `sellers`,
  `payment-method` y el registro de producto de `inventario` (con wrapper
  `GenericResponse` en tiempo de ejecución), las pruebas existentes DEBEN actualizarse
  también en sus aserciones de cuerpo de respuesta y de manejo de errores, ya que el
  comportamiento observable cambia intencionalmente (ver User Story 3 y FR-004).

### Key Entities

- **Tipo de respuesta centralizado**: cada una de las clases hoy definidas en
  `src/shared/response/` (`BrandResponse`, `ClassificationResponse`, `GenericResponse`,
  `InventoryResponse`, `PaymentMethodResponse`, `SellerResponse`, `SuppliersResponse`).
  Se dividen en dos grupos según su efecto real: (a) anotaciones de tipo de TypeScript
  sin efecto en tiempo de ejecución (`BrandResponse`, `ClassificationResponse`,
  `SuppliersResponse`) — eliminarlas no cambia el cuerpo de la respuesta, salvo la
  exclusión consistente de campos de Mongoose no declarados; y (b) wrappers construidos
  en tiempo de ejecución que envuelven el resultado en `{status, message, data}`
  (`GenericResponse` y sus subclases `SellerResponse`, `PaymentMethodResponse`,
  `InventoryResponse`) — eliminarlos cambia intencionalmente el cuerpo de la respuesta al
  resultado directo de la operación. Esta funcionalidad elimina ambos grupos.
- **Resultado directo**: el valor que ya produce cada operación de Mongoose (p. ej.
  `Model.create()`, `Model.find()`, `Model.findByIdAndDelete()`) y que, tras esta
  funcionalidad, se devuelve sin intermediarios de tipado compartido.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El 100% de los archivos fuente bajo `src/` queda libre de referencias a
  `@shared/response` (verificable por búsqueda de texto, cero coincidencias).
- **SC-002**: El 100% de los endpoints cuyo tipo de `@shared/response` era únicamente una
  anotación de TypeScript (`brands`, `classifications`, `suppliers`) sigue respondiendo,
  para la misma petición de prueba, con un cuerpo de respuesta exitosa idéntico en campos
  y valores al que tenía antes de esta funcionalidad, salvo por la exclusión consistente
  de campos de Mongoose no declarados en el tipo antiguo (p. ej. `__v`). El 100% de los
  endpoints cuyo tipo de `@shared/response` extendía `GenericResponse` (`sellers`,
  `payment-method`, registro de producto de `inventario`) responde, para la misma
  petición de prueba, con el resultado directo de la operación de Mongoose en lugar del
  wrapper `{status, message, data}` que tenían antes.
- **SC-003**: El 100% de las rutas de error cubiertas por pruebas existentes para
  `suppliers` e `inventario` (fuera del registro de producto) sigue respondiendo con el
  mismo código de estado HTTP que antes de esta funcionalidad.
- **SC-004**: La suite de pruebas unitarias existente (`yarn test`) sigue en verde tras
  aplicar esta funcionalidad; las pruebas de `brands`, `classifications` y `suppliers`
  solo requieren cambios de imports/tipos si aplica, mientras que las de `sellers`,
  `payment-method` e `inventario` (registro de producto) se actualizan también en sus
  aserciones de comportamiento conforme a FR-006.
- **SC-005**: El 100% de los endpoints de `sellers`, `payment-method` y registro de
  producto de `inventario` responde a un error de la capa de servicio con un código de
  estado HTTP de error real (vía `HttpException`), en lugar de un código 200/201 con
  `status: 500` dentro del cuerpo, como ocurría antes de esta funcionalidad.

## Assumptions

- Los tipos `BrandResponse`, `ClassificationResponse` y `SuppliersResponse` se usan hoy
  únicamente como anotaciones de tipo de TypeScript (confirmado al inspeccionar
  `brand.response.ts`/`suppliers.response.ts`/`classification.response.ts` y su uso en
  los servicios y controladores correspondientes), no como serializadores ni
  transformadores en tiempo de ejecución; eliminarlos no altera el cuerpo de las
  respuestas HTTP, salvo la exclusión consistente de campos no declarados como `__v`.
- `GenericResponse` y sus subclases `SellerResponse`, `PaymentMethodResponse` e
  `InventoryResponse` SÍ tienen efecto en tiempo de ejecución hoy (confirmado en
  `sellers.service.ts`, `payment-method.service.ts` e
  `inventario.service.ts#registerProduct`, que construyen `new SellerResponse()` /
  `new PaymentMethodResponse()` / `new InventoryResponse()` y envuelven el resultado en
  `{status, message, data}`); eliminarlos cambia intencionalmente el cuerpo de las
  respuestas de esos endpoints, como lo establece User Story 3.
- `GenericResponse` no tiene ningún importador fuera de `src/shared/response/` en el
  estado actual del repositorio, por lo que se asume seguro eliminarla junto con el
  resto.
- El alias `@shared/*` en `tsconfig.json` se mantiene sin cambios; esta funcionalidad
  solo retira el subdirectorio `response/` y sus referencias, no el mecanismo de alias
  en sí.
- No se requiere introducir una convención de reemplazo (como tipos de respuesta locales
  por módulo) salvo que el propio código ya tuviera uno; la petición del usuario indica
  que las respuestas "ya no seguirán ese patrón", por lo que el valor devuelto por la
  operación de datos basta como contrato de retorno.
