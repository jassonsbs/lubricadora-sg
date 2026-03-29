# Modelo de Datos Garaje

Fuente de verdad: `prisma/garage/schema.prisma`.

## Entidades principales

- `GarageSite`: sede del garaje.
- `ParkingSpot`: spots fisicos (actualmente opcionales para operacion).
- `GarageCustomer`: cliente.
- `GarageVehicle`: vehiculo (placa unica).
- `RatePlan`: plan de tarifas.
- `RateRule`: reglas por tipo y tamano (`DAY_FLAT`, `WEEK_PASS`, `MONTH_PASS`).
- `GarageSubscription`: suscripciones mensualistas/semanales.
- `ParkingStay`: estadia (`OPEN`, `CLOSED`, `VOIDED`).
- `ParkingPayment`: pagos por estadia.
- `PartnerAgreement`: convenio comercial.
- `AgreementRule`: regla de descuento del convenio.
- `NotificationOutbox`: cola de notificaciones.

## Relaciones clave

- `GarageCustomer 1:N GarageVehicle`
- `GarageVehicle 1:N ParkingStay`
- `GarageVehicle 1:N GarageSubscription`
- `RatePlan 1:N RateRule`
- `RatePlan 1:N GarageSubscription`
- `ParkingStay 1:N ParkingPayment`
- `PartnerAgreement 1:N AgreementRule`
- `PartnerAgreement 1:N ParkingStay` (cuando se aplica convenio)

## Enums relevantes

- `VehicleSize`: `SMALL | MEDIUM | LARGE`
- `StayStatus`: `OPEN | CLOSED | VOIDED`
- `SubscriptionStatus`: `ACTIVE | EXPIRED | CANCELLED | PAUSED`
- `RateRuleKind`: `DAY_FLAT | WEEK_PASS | MONTH_PASS`
- `PaymentMethod`: `CASH | TRANSFER | CARD`
- `AgreementBenefitType`: `FIXED_DISCOUNT | PERCENT_DISCOUNT`

## Notas operativas

- `ParkingStay.entryObservation` se usa para observaciones de ingreso.
- `ParkingStay.ticketId` y `ticketQrToken` son identificadores de ticket/QR.
- `chargedUsd`, `agreementDiscountUsd` y montos se guardan en `Decimal`.
- El dashboard actual usa conteo de `ParkingStay OPEN` (no capacidad de spots).
