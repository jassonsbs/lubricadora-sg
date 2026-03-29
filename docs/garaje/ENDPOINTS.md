# Endpoints API - Modulo Garaje

Base path: `/api/garaje`

## 1) Recepcion

### `POST /checkin`

Crea una estadia `OPEN` o reutiliza la existente por placa.

- Body:
  - `plate` (string, requerido)
  - `vehicleSize` (`SMALL|MEDIUM|LARGE`, opcional)
  - `entryObservation` (string, opcional, max 500)
- Reglas:
  - Si ya existe `OPEN` para placa: `reused=true`, no modifica registro.
- Respuesta:
  - `ok`, `reused`, `stay`, `vehicle`, `subscription`

## 2) Salida y cobro

### `GET /checkout?q=<placa_o_qr>&mode=AUTO|QR|PLATE[&agreementCode=...]`

Preview de cobro para una estadia `OPEN`.

- Query:
  - `q` requerido
  - `mode` opcional (`AUTO` default)
  - `agreementCode` opcional
- Respuesta:
  - `stay`, `timing`, `pricing`, `agreement`

### `POST /checkout`

Cierra estadia y crea pago (si total > 0).

- Body:
  - `ticketQrToken` o `plate` (uno requerido)
  - `paymentMethod` (`CASH|TRANSFER|CARD`) requerido si total > 0
  - `agreementCode` opcional
  - `reference`, `operatorUserId` opcionales
- Respuesta:
  - `ok`, `stay`, `payment`, `agreement`, `vehicle`

## 3) Mensualistas

### `GET /mensualistas[?q=...][&plate=...][&take=1..200]`

Lista mensualistas (vehiculos vinculados a cliente) y su suscripcion activa.

### `POST /mensualistas`

Alta/edicion cliente + vehiculo por placa.

- Requeridos:
  - `plate`, `fullName`
  - al menos `phone` o `email`
- Opcionales:
  - `size`, `brand`, `model`, `color`

### `POST /mensualistas/recordatorios/generar`

Genera outbox de recordatorios por vencer.

- Body:
  - `daysAhead` (0..30, default 3)

## 4) Suscripciones

### `GET /suscripciones?plate=...`

Consulta suscripciones de una placa y estado activo.

### `POST /suscripciones`

Crea nueva suscripcion (`WEEK` o `MONTH`) si no existe activa.

### `POST /suscripciones/renovar`

Renueva/extiende suscripcion activa o crea una nueva si no existe.

### `POST /suscripciones/expirar`

Expira suscripciones vencidas.

- Body opcional:
  - `plate` para scope por vehiculo

## 5) Reportes

### `GET /reportes/dia?date=YYYY-MM-DD`

Totales y detalle de pagos del dia.

### `GET /reportes/rango?from=YYYY-MM-DD&to=YYYY-MM-DD`

Totales y detalle por rango.

### `GET /reportes/mensual?month=YYYY-MM`

Totales del mes y agregado por dia.

## 6) Configuracion

### `GET /tarifas`

Devuelve mapa de tarifas para `DEFAULT` por `kind + vehicleSize`.

### `POST /tarifas`

Upsert de reglas de tarifa.

- Body:
  - `entries[]` con `{ kind, vehicleSize, priceUsd }`

### `GET /convenios`

Lista convenios y reglas activas.

### `POST /convenios`

Crea/actualiza convenio por `code` y agrega regla activa.

## 7) Utilidades

### `POST /spots/init`

Inicializa spots por prefijo/cantidad.

- Body opcional:
  - `prefix` (default `LSG`)
  - `count` (default `40`)

### `GET /ocupacion[?capacity=...]`

Devuelve ocupacion calculada por `OPEN` y spots activos (o override en query).

---

## Errores comunes (estandar)

- `400`: validacion de request / parametros faltantes
- `404`: entidad no encontrada (ej. estadia OPEN)
- `409`: conflicto de negocio (ej. suscripcion activa existente)

Las respuestas de error usan formato base:

```json
{ "ok": false, "error": "mensaje" }
```
