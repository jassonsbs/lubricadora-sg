-- Alinea `Product` con el catálogo: `categoryId` → `ProductCategory`, `type` coherente con `CategoryAllowedType`.
-- Idempotente: sirve si la BD quedó con `db push` antiguo o sin migraciones aplicadas.

-- Limpia columna de subtipos si quedó de una migración intermedia.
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

-- Backfill desde etiqueta legada `category` (texto), si aún existe.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'Product' AND column_name = 'category'
  ) THEN
    UPDATE "Product" p
    SET "categoryId" = c.id
    FROM "ProductCategory" c
    WHERE p."category" = c."labelEs"
      AND p."categoryId" IS NULL;

    UPDATE "Product" p
    SET "categoryId" = (SELECT id FROM "ProductCategory" WHERE code = 'GENERAL' LIMIT 1)
    WHERE p."categoryId" IS NULL;
  END IF;
END $$;

-- Sin columna legada: filas sin categoría → GENERAL.
UPDATE "Product" p
SET "categoryId" = (SELECT id FROM "ProductCategory" WHERE code = 'GENERAL' LIMIT 1)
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

-- Si el par (categoría, type) no está en la matriz permitida, asigna el tipo «principal»
-- de esa categoría (mismo orden que `CATEGORY_ALLOWED_TYPES` en el código), no alfabético
-- del enum (evita p.ej. GENERAL_PART antes que LUBRICANT en Lubricantes).
UPDATE "Product" p
SET "type" = (
  CASE (SELECT code FROM "ProductCategory" WHERE id = p."categoryId")
    WHEN 'LUBRICANTES' THEN 'LUBRICANT'::"ProductType"
    WHEN 'FILTROS' THEN 'FILTER'::"ProductType"
    WHEN 'PERNOS' THEN 'HARDWARE'::"ProductType"
    WHEN 'ADDITIVE_CHEMICAL' THEN 'CHEMICAL'::"ProductType"
    WHEN 'SPARE_PART' THEN 'GENERAL_PART'::"ProductType"
    WHEN 'ELECTRICO' THEN 'ELECTRICAL'::"ProductType"
    WHEN 'CLEANING' THEN 'GENERAL_PART'::"ProductType"
    WHEN 'SERVICE' THEN 'SERVICE'::"ProductType"
    WHEN 'GENERAL' THEN 'GENERAL_PART'::"ProductType"
    ELSE COALESCE(
      (SELECT c."typeCode" FROM "CategoryAllowedType" c WHERE c."categoryId" = p."categoryId" LIMIT 1),
      'GENERAL_PART'::"ProductType"
    )
  END
)
WHERE NOT EXISTS (
  SELECT 1
  FROM "CategoryAllowedType" x
  WHERE x."categoryId" = p."categoryId" AND x."typeCode" = p."type"
);
