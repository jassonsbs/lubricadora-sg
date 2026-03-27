-- Borra TODAS las filas de las tablas de la app (mantiene esquema y enums).
-- Orden + CASCADE: PostgreSQL resuelve FKs entre estas tablas.
-- RESTART IDENTITY: reinicia secuencias (ej. Customer.id autoincrement).

TRUNCATE TABLE
  "OrderItem",
  "Order",
  "Appointment",
  "ServiceBay",
  "ServiceOrder",
  "Vehicle",
  "Technician",
  "Customer",
  "CarModelMaster",
  "Product"
RESTART IDENTITY CASCADE;

TRUNCATE TABLE "CategoryAllowedType" RESTART IDENTITY CASCADE;
TRUNCATE TABLE "ProductCategory" RESTART IDENTITY CASCADE;
TRUNCATE TABLE "ProductTypeDefinition" RESTART IDENTITY CASCADE;
