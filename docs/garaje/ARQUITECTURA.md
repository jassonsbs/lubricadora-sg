# Arquitectura del Modulo Garaje

## 1) Capas

- **UI/App Router**
  - `src/app/(garaje)/garaje/page.tsx` (dashboard)
  - `src/app/(garaje)/garaje/recepcion/page.tsx`
  - `src/app/(garaje)/garaje/salida-cobro/page.tsx`
  - `src/app/(garaje)/garaje/patio/page.tsx`
  - `src/app/(garaje)/garaje/mensualistas/page.tsx`
  - `src/app/(garaje)/garaje/reportes/page.tsx`
  - `src/app/(garaje)/garaje/configuracion/page.tsx`

- **Componentes de vista**
  - `src/components/garaje/garaje-dashboard-view.tsx`
  - `src/components/garaje/garaje-recepcion-view.tsx`
  - `src/components/garaje/garaje-checkout-view.tsx`
  - `src/components/garaje/garaje-patio-view.tsx`
  - `src/components/garaje/garaje-mensualistas-view.tsx`
  - `src/components/garaje/garaje-reportes-view.tsx`
  - `src/components/garaje/garaje-configuracion-view.tsx`

- **API routes (Backend BFF)**
  - `src/app/api/garaje/**/route.ts`

- **Servicios server**
  - `src/services/garaje-dashboard.service.ts`
  - `src/services/garaje-patio.service.ts`

- **Persistencia**
  - `prisma/garage/schema.prisma`
  - `src/lib/prisma-garaje.ts`

## 2) Principios funcionales aplicados

- Placa normalizada a mayusculas y sin guion para consultas.
- Check-in idempotente por placa: si hay estadia `OPEN`, se consulta y no se modifica.
- Checkout con preview (`GET`) y cierre (`POST`) con calculo consistente.
- Convenios como seleccion configurada (no texto libre operativo).
- Reportes por fecha/rango/mes en timezone Ecuador (`-05:00`).
- UI con formato de fecha deterministico para evitar hydration mismatch.

## 3) Flujos principales

### 3.1 Recepcion (Check-in)

1. Validar placa y datos base.
2. Buscar estadia `OPEN` por placa:
   - si existe: devolver `reused=true`, sin escribir cambios.
   - si no existe: crear/actualizar vehiculo y crear `ParkingStay OPEN`.
3. Asociar suscripcion activa si aplica.

### 3.2 Salida y cobro (Checkout)

1. Buscar estadia `OPEN` por QR o placa.
2. Calcular tarifa base por regla `DAY_FLAT` (o suscripcion activa = 0).
3. Aplicar convenio activo (fijo o porcentaje con tope).
4. Si total > 0, exigir `paymentMethod`.
5. Cerrar estadia y registrar pago en una transaccion.

### 3.3 Mensualistas

1. Alta/edicion cliente + vehiculo (upsert por placa).
2. Renovar/crear suscripcion semanal o mensual.
3. Expirar suscripciones vencidas manualmente o por job.
4. Generar recordatorios en outbox (WhatsApp/Email).

## 4) Timezone y fechas

- Operacion en Ecuador continental (UTC-05 fijo).
- Corte diario/reportes usando rango `T00:00:00-05:00` a `T23:59:59.999-05:00`.
- En UI, evitar `toLocaleString` no deterministico en SSR para campos sensibles.

## 5) Estado actual de caja

- Se removio la logica de caja del flujo de UI/API de garaje.
- El esquema aun conserva entidades `CashSession` y campo `cashSessionId` en pagos, pero no se usan en las rutas activas del modulo.
