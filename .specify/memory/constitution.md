<!--
Sync Impact Report
==================
Version change: 1.0.1 → 2.0.0
Rationale: Eliminación del principio "Formas de Respuesta Centralizadas" a
petición explícita del usuario. La eliminación de un principio es un cambio
de gobernanza incompatible hacia atrás (MAJOR), ya que una regla antes
obligatoria deja de exigirse.

Modified principles:
  - "II. Formas de Respuesta Centralizadas" → ELIMINADO
  - "III. Manejo Consistente de Errores en Controladores" → renumerado a "II."
  - "IV. Configuración Dirigida por Variables de Entorno" → renumerado a "III."
  - "V. Cobertura de Pruebas para la Lógica de Negocio" → renumerado a "IV."

Added sections: ninguna
Removed sections: Principio "Formas de Respuesta Centralizadas" (II)

Deferred / TODO placeholders: ninguno.

Templates requiring follow-up: ninguno (el alcance de este comando se limita
al archivo de la constitución). El código existente en
`src/shared/response/*` ya no está gobernado por un principio explícito;
cualquier decisión sobre mantenerlo, migrarlo o refactorizarlo queda fuera
del alcance de este comando — ver Next Actions.
-->

# Constitución de Fokin App Backend

## Principios Fundamentales

### I. Estructura de Módulos por Funcionalidad
Toda funcionalidad de dominio (p. ej. `registros/suppliers`, `registros/brands`,
`registros/classifications`, `registros/sellers`, `registros/payment-method`,
`inventario`) DEBE seguir la estructura de módulo de Nest establecida: un
`<feature>.module.ts` que registre `MongooseModule.forFeature` junto con el
controlador/proveedor, un `<feature>.controller.ts` delgado que delegue en el
servicio, un `<feature>.service.ts` que concentre la lógica de negocio e
inyecte el `Model` de Mongoose directamente, un directorio `dto/` con DTOs de
solicitud basados en `class-validator`, y un directorio `schema/` con clases
Mongoose decoradas con `@Schema()` construidas mediante `SchemaFactory`. Las
nuevas funcionalidades NO DEBEN inventar una estructura alternativa; los
subdominios transversales (como que `SuppliersModule` también se importe en
`RegistrosModule`) se comparten, no se duplican.
**Justificación**: una forma única y predecible por funcionalidad mantiene el
código navegable a medida que crecen los dominios y permite a cualquier
colaborador razonar sobre un módulo sin tener que reaprender su estructura.

### II. Manejo Consistente de Errores en Controladores
Los controladores DEBEN capturar los errores de la capa de servicio y
relanzarlos como `HttpException` con un `HttpStatus` apropiado, siguiendo el
patrón existente en `SuppliersController`. Los errores sin tratar NO DEBEN
propagarse directamente a los clientes desde los nuevos endpoints.
**Justificación**: una traducción uniforme de errores mantiene coherentes las
respuestas de error de la API y evita filtrar detalles internos de las
excepciones a quienes consumen la API.

### III. Configuración Dirigida por Variables de Entorno
`NODE_ENV` DEBE establecerse antes de iniciar la aplicación, y debe existir un
archivo `<NODE_ENV>.env` correspondiente (p. ej. `development.env`,
`local.env`, `production.env`, `release.env`) en la raíz del repositorio, ya
que `ConfigModule.forRoot` carga
`envFilePath: ${process.cwd()}/${process.env.NODE_ENV}.env`. Las variables
requeridas son `APP_PORT`, `APP_ADDRESS`, `DATABASE_ADDRESS` y
`DATABASE_PORT`. Solo `start:local` establece `NODE_ENV` automáticamente;
cualquier otro script de ejecución DEBE exportar `NODE_ENV` explícitamente.
La imagen Docker de producción DEBE seguir fijando `NODE_ENV=release` e
incluir `release.env`.
**Justificación**: la aplicación no arranca sin un archivo de entorno
resoluble, por lo que esta restricción documenta un requisito de ejecución
estricto y no una preferencia de estilo.

### IV. Cobertura de Pruebas para la Lógica de Negocio
La lógica de negocio añadida a un servicio o controlador DEBE estar cubierta
por pruebas unitarias de Jest siguiendo la convención `*.spec.ts`
(`rootDir: src`, transformado con `ts-jest`). El comportamiento nuevo o
modificado en un módulo de funcionalidad DEBE incluir las actualizaciones de
spec correspondientes, ejecutables mediante `yarn test`,
`npx jest <archivo>` o `npx jest -t "<nombre>"`. Los cambios que alteren
contratos entre módulos (p. ej. las referencias de `inventario` hacia
`Brand`/`Classification`/`Suppliers`) DEBERÍAN ejercitarse con
`yarn test:e2e` cuando sea práctico.
**Justificación**: el proyecto no expone ninguna verificación de tipos en
tiempo de ejecución a nivel HTTP más allá de la validación de DTOs, por lo
que la cobertura de pruebas es la principal salvaguarda contra regresiones
en la lógica de los servicios.

## Restricciones Tecnológicas

El stack es fijo: NestJS con el adaptador Fastify, MongoDB vía Mongoose, DTOs
con `class-validator`/`class-transformer`, y los alias de ruta `@/*` /
`@shared/*` definidos en `tsconfig.json`. El registro (logging) global de
solicitudes y respuestas DEBE seguir implementado mediante `AppMiddleware`
(`src/app.middleware.ts`) aplicado a todas las rutas. La generación de
códigos QR y de barras para el inventario DEBE seguir usando los paquetes
existentes `qrcode` y `jsbarcode` (`src/inventario/generators/`) en lugar de
introducir una librería competidora sin justificación.

## Flujo de Desarrollo

El lint (`yarn lint`) y el formateo (`yarn format`) DEBEN ejecutarse antes de
dar por completado un cambio; el lint cubre `src`, `apps`, `libs` y `test`.
Los endpoints de eliminación PUEDEN usar `@Query('id')` (como en
`suppliers`) o `@Param('id')` (como en `inventario`) — una nueva
funcionalidad DEBE seguir la convención que use el módulo hermano más
cercano existente, en lugar de inventar un tercer patrón, ya que el código
base no impone una convención global única. Los cambios que afecten el
cableado de módulos (`app.module.ts`, archivos `.module.ts` de cada
funcionalidad) DEBEN mantener consistentes los registros de
`MongooseModule.forFeature` y las importaciones de subdominios compartidos
(p. ej. `SuppliersModule` tanto en `AppModule` como en `RegistrosModule`).

## Gobernanza

Esta constitución prevalece sobre directrices en conflicto provenientes de
comentarios informales, descripciones de PR o prácticas previas no
documentadas. Las enmiendas DEBEN realizarse editando
`.specify/memory/constitution.md`, actualizando la versión según versionado
semántico (MAJOR para eliminaciones/redefiniciones incompatibles de
principios, MINOR para principios/secciones nuevos o ampliados de forma
material, PATCH para aclaraciones y correcciones de redacción), y
registrando el cambio mediante un Sync Impact Report en la parte superior
del archivo. Todos los PRs y revisiones de código DEBEN verificar el
cumplimiento de los Principios Fundamentales anteriores; cualquier
desviación deliberada DEBE señalarse y justificarse en la descripción del PR
en lugar de introducirse silenciosamente. `CLAUDE.md` sigue siendo la fuente
de referencia para la guía de comandos y arquitectura del día a día; esta
constitución rige las reglas no negociables que dicha guía no puede
contradecir.

**Versión**: 2.0.0 | **Ratificada**: 2026-10-06 | **Última Modificación**: 2026-10-06
