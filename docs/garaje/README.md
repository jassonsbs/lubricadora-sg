# Documentacion del Modulo Garaje

Esta carpeta documenta exclusivamente el modulo `garaje`, separado del ERP/Lubricadora.

## Alcance

- Dashboard de operacion
- Recepcion (check-in)
- Salida y cobro (checkout)
- Vehiculos en patio
- Mensualistas
- Reportes
- Configuracion (tarifas, convenios, recordatorios)

## Mapa rapido

- `ARQUITECTURA.md`: estructura tecnica del modulo (frontend, API, servicios, Prisma).
- `MODELO_DATOS.md`: entidades, relaciones y enums del esquema `prisma/garage/schema.prisma`.
- `ENDPOINTS.md`: contrato funcional de endpoints `src/app/api/garaje/**`.
- `ESTRUCTURAS_JSON.md`: payloads/respuestas JSON para frontend e integraciones.

## Ubicaciones clave en codigo

- Front routes: `src/app/(garaje)/garaje/**`
- Vistas UI: `src/components/garaje/**`
- API routes: `src/app/api/garaje/**`
- Servicios server: `src/services/garaje-*.service.ts`
- Prisma schema (garaje): `prisma/garage/schema.prisma`
- Seed de pruebas: `prisma/garage/seed.ts`

## Comandos utiles

```bash
# Generar cliente Prisma de garaje
npm run db:garage:generate

# Aplicar migraciones pendientes
npm run db:garage:migrate:deploy

# Poblar datos de prueba
npm run db:garage:seed

# Inicializar spots
npm run db:garage:spots:init
```

## Nota de separacion con Lubricadora

La base de datos y cliente Prisma de garaje viven en esquema/cliente separado:

- `DATABASE_URL_GARAJE`
- Cliente Prisma: `node_modules/.prisma/client-garage`

Esto evita mezclar entidades y migraciones con `prisma/schema.prisma` del ERP general.
