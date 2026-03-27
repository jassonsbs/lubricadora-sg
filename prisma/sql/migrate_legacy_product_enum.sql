-- =============================================================================
-- Migración: enum ProductType antiguo (OilFilter, AirFilter, …) → enum actual.
-- Ejecutar UNA VEZ si `npx prisma db push` falla con:
--   invalid input value for enum "ProductType_new": "OilFilter"
--
-- Uso: npm run db:migrate-legacy-product
-- Luego: npx prisma db push
-- Opcional: npx prisma db seed  (para category, costPrice, filterRole, etc.)
-- =============================================================================

BEGIN;

CREATE TYPE "ProductType_new" AS ENUM (
  'LUBRICANT',
  'FILTER',
  'SPARK_PLUG',
  'HARDWARE',
  'ELECTRICAL',
  'CHEMICAL',
  'SERVICE',
  'GENERAL_PART'
);

ALTER TABLE "Product" ADD COLUMN "type_new" "ProductType_new";

UPDATE "Product" SET "type_new" = (
  CASE "type"::text
    WHEN 'OilFilter' THEN 'FILTER'::"ProductType_new"
    WHEN 'AirFilter' THEN 'FILTER'::"ProductType_new"
    WHEN 'CabinFilter' THEN 'FILTER'::"ProductType_new"
    WHEN 'Oil' THEN 'LUBRICANT'::"ProductType_new"
    WHEN 'Other' THEN 'GENERAL_PART'::"ProductType_new"
    ELSE 'GENERAL_PART'::"ProductType_new"
  END
);

ALTER TABLE "Product" DROP COLUMN "type";
DROP TYPE "ProductType";

ALTER TYPE "ProductType_new" RENAME TO "ProductType";

ALTER TABLE "Product" RENAME COLUMN "type_new" TO "type";

ALTER TABLE "Product"
  ALTER COLUMN "type" SET NOT NULL,
  ALTER COLUMN "type" SET DEFAULT 'GENERAL_PART'::"ProductType";

-- Evitar pérdida de marca cuando Prisma quite `brandLabel` en el push siguiente
DO $preserve$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'Product' AND column_name = 'brandLabel'
  ) THEN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'Product' AND column_name = 'brand'
    ) THEN
      ALTER TABLE "Product" ADD COLUMN "brand" TEXT;
    END IF;
    UPDATE "Product" SET "brand" = "brandLabel" WHERE "brand" IS NULL AND "brandLabel" IS NOT NULL;
  END IF;
END
$preserve$;

COMMIT;
