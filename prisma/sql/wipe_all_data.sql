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

-- Catálogos referenciados por CarModelMaster (vacío tras el bloque anterior).
TRUNCATE TABLE "Brand", "ViscosityGrade", "BrakeFluidSpec" RESTART IDENTITY CASCADE;

TRUNCATE TABLE "TypeProduct" RESTART IDENTITY CASCADE;
TRUNCATE TABLE "ProductCategory" RESTART IDENTITY CASCADE;
