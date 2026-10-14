# Quickstart: Validar la eliminación del patrón de respuestas centralizadas

Guía para validar manualmente, extremo a extremo, que la funcionalidad quedó
implementada según `spec.md`/`contracts/response-contracts.md`. No sustituye
`yarn test`; es la comprobación con la API real.

## Prerrequisitos

- `NODE_ENV` configurado y su archivo `<NODE_ENV>.env` presente en la raíz
  (ver `CLAUDE.md` § Environment configuration). Para desarrollo local:
  `yarn start:local` (usa `NODE_ENV=local`, requiere `local.env`).
- MongoDB accesible en `DATABASE_ADDRESS`/`DATABASE_PORT` del `.env` elegido.
- `yarn install` ya ejecutado.

## 1. Confirmar que `src/shared/response/` desapareció (FR-001/FR-002/SC-001)

```bash
# No debe existir el directorio
test ! -d src/shared/response && echo "OK: directorio eliminado"

# No debe haber ninguna coincidencia de texto
grep -rn "@shared/response" src/ && echo "FALLÓ: quedan referencias" || echo "OK: cero referencias"
```

## 2. Levantar el servidor

```bash
yarn start:local
# o: NODE_ENV=development yarn start   (requiere development.env)
```

## 3. Grupo A — mismo cuerpo salvo `__v` (brands, classifications, suppliers)

Para cada módulo, repetir create → get-all → delete y comparar contra
`contracts/response-contracts.md` § Grupo A:

```bash
curl -s -X POST http://localhost:$APP_PORT/brands/add \
  -H 'Content-Type: application/json' \
  -d '{"name":"Marca Quickstart","description":"desc","sub_brand":"sub"}' | jq .
# Esperado: objeto con _id, name, description, sub_brand — SIN campo __v

curl -s http://localhost:$APP_PORT/brands | jq .
# Esperado: arreglo de documentos, igual que antes de esta funcionalidad (ya excluía __v)

curl -s -X DELETE "http://localhost:$APP_PORT/brands/delete?id=<ID_CREADO>" | jq .
# Esperado: el documento eliminado, SIN campo __v
```

Repetir el mismo patrón para `classifications` (`/classifications/add`,
`/classifications`, `/classifications/delete?id=`) y `suppliers`
(`/suppliers/add`, `/suppliers`, `/suppliers/delete?id=` — este último sigue
devolviendo un `string`, sin cambios).

## 4. Grupo B — wrapper eliminado, resultado directo (sellers, payment-method, inventario)

```bash
curl -s -X POST http://localhost:$APP_PORT/sellers/add \
  -H 'Content-Type: application/json' \
  -d '{"nombre":"Juan","apellido_paterno":"Pérez","apellido_materno":"López","telefono":"555","curp":"XXXX"}' | jq .
# Esperado: el documento Seller completo (_id, nombre, apellido_paterno, ...),
# NO { status, message, data }

curl -s http://localhost:$APP_PORT/sellers | jq .
# Esperado: arreglo de documentos Seller directamente, sin wrapper

curl -s -X DELETE "http://localhost:$APP_PORT/sellers/delete?id=<ID_CREADO>" | jq .
# Esperado: el documento Seller eliminado, sin wrapper
```

Repetir para `payment-method` (`/payment-method/add`, `/payment-method`,
`/payment-method/delete?id=`) y para el registro de producto de inventario
(`POST /inventory/add`, requiere `brand`/`classification`/`supplier` válidos
ya existentes).

## 5. Rutas de error (User Story 2 y FR-004/SC-005)

```bash
# Suppliers: ya tenía manejo de error — debe seguir igual (HTTP 500 real)
curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:$APP_PORT/suppliers/add \
  -H 'Content-Type: application/json' -d '{}'
# Esperado: mismo HttpStatus que antes de esta funcionalidad (ver suppliers.controller.spec.ts)

# Sellers/payment-method/inventario: antes devolvían 200/201 con status:500 en el cuerpo;
# ahora deben devolver un HTTP real de error
curl -s -o /dev/null -w "%{http_code}\n" -X DELETE "http://localhost:$APP_PORT/sellers/delete?id=000000000000000000000000"
# Esperado: 500 (HttpException), NO 200 con status:500 dentro del body
```

## 6. Suite automatizada (SC-003/SC-004)

```bash
yarn test
# brands/classifications/suppliers: deben pasar sin tocar aserciones de comportamiento
# sellers/payment-method/inventario: aserciones de cuerpo/error actualizadas (FR-006) deben pasar en verde

yarn test:e2e   # opcional, si se quiere ejercitar contratos entre módulos (Principio IV)
```

## Resultado esperado

Todos los pasos anteriores coinciden con `contracts/response-contracts.md`;
cualquier discrepancia indica una tarea pendiente en `tasks.md` (aún no
generado por este comando).
