# Estructuras JSON - Modulo Garaje

Este archivo describe contratos JSON usados por frontend y API de garaje.

## 1) Dashboard (`getGarajeDashboardData`)

Referencia: `src/services/garaje-dashboard.service.ts`

```json
{
  "occupancy": { "occupied": 8 },
  "dayFlow": { "entries": 4, "exits": 1 },
  "revenueToday": { "amountUsd": 3.8, "paymentsCount": 2 },
  "alerts": {
    "expiringSubscriptions": 1,
    "expiringList": [
      {
        "id": 12,
        "plate": "CRM2222",
        "customerName": "Maria Lopez",
        "endsAt": "2026-03-29T05:00:00.000Z"
      }
    ]
  },
  "asOf": "2026-03-27T16:00:00.000Z"
}
```

## 2) Check-in (`POST /api/garaje/checkin`)

### Request

```json
{
  "plate": "ABC1234",
  "vehicleSize": "MEDIUM",
  "entryObservation": "Rayon en puerta derecha"
}
```

### Response (nueva estadia)

```json
{
  "ok": true,
  "reused": false,
  "stay": {
    "id": "uuid",
    "status": "OPEN",
    "enteredAt": "ISO",
    "ticketId": "A1B2C3D4E5",
    "ticketQrToken": "token",
    "entryObservation": "texto o null"
  },
  "vehicle": { "id": 1, "plate": "ABC1234", "size": "MEDIUM" },
  "subscription": { "active": false }
}
```

### Response (reutilizada, no modifica)

```json
{
  "ok": true,
  "reused": true,
  "stay": { "id": "uuid", "status": "OPEN", "ticketId": "...", "ticketQrToken": "..." },
  "vehicle": { "id": 1, "plate": "ABC1234", "size": "MEDIUM" },
  "subscription": { "active": true, "id": 99, "endsAt": "ISO" }
}
```

## 3) Checkout preview (`GET /api/garaje/checkout`)

```json
{
  "ok": true,
  "stay": {
    "id": "uuid",
    "ticketId": "ABCDEF1234",
    "ticketQrToken": "token",
    "enteredAt": "ISO",
    "vehicle": { "id": 1, "plate": "ABC1234", "size": "MEDIUM" }
  },
  "timing": { "now": "ISO", "durationMinutes": 130, "durationLabel": "2 h 10 min" },
  "pricing": {
    "baseUsd": 4,
    "discountUsd": 1,
    "totalUsd": 3,
    "appliedRuleKind": "DAY_FLAT",
    "notes": "texto",
    "roundingRule": "texto"
  },
  "agreement": { "appliedAgreementId": 2, "agreementCode": "RESTO_10" }
}
```

## 4) Checkout cierre (`POST /api/garaje/checkout`)

### Request

```json
{
  "plate": "ABC1234",
  "paymentMethod": "CASH",
  "agreementCode": "RESTO_10",
  "reference": "REC-001",
  "operatorUserId": "admin"
}
```

### Response

```json
{
  "ok": true,
  "stay": {
    "id": "uuid",
    "status": "CLOSED",
    "enteredAt": "ISO",
    "exitedAt": "ISO",
    "chargedUsd": 3,
    "chargedCurrency": "USD",
    "appliedRuleKind": "DAY_FLAT",
    "pricingNotes": "texto"
  },
  "payment": {
    "id": "uuid",
    "method": "CASH",
    "amountUsd": 3,
    "currency": "USD",
    "reference": "REC-001",
    "operatorUserId": "admin",
    "createdAt": "ISO"
  },
  "agreement": { "appliedAgreementId": 2, "agreementCode": "RESTO_10", "discountUsd": 1 },
  "vehicle": { "id": 1, "plate": "ABC1234", "size": "MEDIUM" }
}
```

## 5) Mensualistas (`/api/garaje/mensualistas`)

### GET response

```json
{
  "ok": true,
  "count": 1,
  "mensualistas": [
    {
      "vehicle": { "id": 1, "plate": "CRM1111", "size": "SMALL", "brand": "Kia", "model": "Rio", "color": "Blanco" },
      "customer": { "id": 10, "fullName": "Juan Perez", "phone": "0999999999", "email": "juan@example.com" },
      "activeSubscription": { "id": 5, "startsAt": "ISO", "endsAt": "ISO", "status": "ACTIVE", "ratePlanId": 1 }
    }
  ]
}
```

### POST request

```json
{
  "plate": "CRM1111",
  "fullName": "Juan Perez",
  "phone": "0999999999",
  "email": "juan@example.com",
  "size": "SMALL",
  "brand": "Kia",
  "model": "Rio",
  "color": "Blanco"
}
```

## 6) Reportes (dia/rango/mensual)

- `reportes/dia` y `reportes/rango` devuelven:
  - `totals.amountUsd`
  - `totals.count`
  - `totals.byMethod[]`
  - `payments[]` (detalle)
- `reportes/mensual` agrega:
  - `days[]` con agrupado diario

## 7) Formato de error comun

```json
{
  "ok": false,
  "error": "descripcion del error"
}
```
