-- Migra Product.id de UUID (text) a SERIAL (int) y OrderItem.productId a int.
-- Ejecutar SOLO si aún tienes el esquema antiguo con Product.id tipo text/uuid.
-- Si ya aplicaste `prisma db push` con el schema nuevo, no hace falta este archivo.
--
-- Requisito: no debe haber filas en OrderItem que referencien productos (o borrarlas antes).

BEGIN;

DELETE FROM "OrderItem";

ALTER TABLE "OrderItem" DROP CONSTRAINT IF EXISTS "OrderItem_productId_fkey";

ALTER TABLE "Product" DROP CONSTRAINT "Product_pkey";

ALTER TABLE "Product" DROP COLUMN "id";

ALTER TABLE "Product" ADD COLUMN "id" SERIAL NOT NULL,
  ADD CONSTRAINT "Product_pkey" PRIMARY KEY ("id");

ALTER TABLE "OrderItem" DROP COLUMN "productId";

ALTER TABLE "OrderItem" ADD COLUMN "productId" INTEGER NOT NULL;

ALTER TABLE "OrderItem"
  ADD CONSTRAINT "OrderItem_productId_fkey"
  FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

COMMIT;
