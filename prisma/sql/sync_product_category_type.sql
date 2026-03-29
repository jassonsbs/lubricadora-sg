-- Mismo contenido que la migración `20250324120000_sync_product_category_type`.
-- Úsalo si `prisma migrate deploy` no puede aplicarse (historial distinto) y necesitas alinear a mano:
--   npx prisma db execute --file prisma/sql/sync_product_category_type.sql --schema prisma/schema.prisma

ALTER TABLE "Product" DROP CONSTRAINT IF EXISTS "Product_catalogSubtypeId_fkey";
DROP INDEX IF EXISTS "Product_catalogSubtypeId_idx";
ALTER TABLE "Product" DROP COLUMN IF EXISTS "catalogSubtypeId";

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'Product' AND column_name = 'categoryId'
  ) THEN
    ALTER TABLE "Product" ADD COLUMN "categoryId" INTEGER;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'Product' AND column_name = 'category'
  ) THEN
    UPDATE "Product" p
    SET "categoryId" = c.id
    FROM "ProductCategory" c
    WHERE p."category" = c."category_name"
      AND p."categoryId" IS NULL;

    UPDATE "Product" p
    SET "categoryId" = (SELECT id FROM "ProductCategory" WHERE "category_name" = 'General' LIMIT 1)
    WHERE p."categoryId" IS NULL;
  END IF;
END $$;

UPDATE "Product" p
SET "categoryId" = (SELECT id FROM "ProductCategory" WHERE "category_name" = 'General' LIMIT 1)
WHERE p."categoryId" IS NULL;

ALTER TABLE "Product" ALTER COLUMN "categoryId" SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'Product_categoryId_fkey'
  ) THEN
    ALTER TABLE "Product" ADD CONSTRAINT "Product_categoryId_fkey"
      FOREIGN KEY ("categoryId") REFERENCES "ProductCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'Product' AND column_name = 'category'
  ) THEN
    ALTER TABLE "Product" DROP COLUMN "category";
  END IF;
END $$;

DROP INDEX IF EXISTS "Product_category_type_idx";
CREATE INDEX IF NOT EXISTS "Product_categoryId_type_idx" ON "Product"("categoryId", "type");

UPDATE "Product" p
SET "type" = (
  SELECT c."typeCode"
  FROM "CategoryAllowedType" c
  WHERE c."categoryId" = p."categoryId"
  ORDER BY c."typeCode"::text
  LIMIT 1
)
WHERE NOT EXISTS (
  SELECT 1
  FROM "CategoryAllowedType" x
  WHERE x."categoryId" = p."categoryId" AND x."typeCode" = p."type"
);
