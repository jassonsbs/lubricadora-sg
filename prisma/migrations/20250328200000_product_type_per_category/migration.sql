-- Tipos de producto por categoría: ProductTypeDefinition (categoryId + type_name), sin enum ProductType.
-- Product pasa a usar typeDefinitionId.

ALTER TABLE "ProductTypeDefinition" RENAME TO "ProductTypeDefinition_old";
-- El PK sigue llamándose "ProductTypeDefinition_pkey"; hay que renombrarlo para poder recrear la tabla nueva.
ALTER TABLE "ProductTypeDefinition_old" RENAME CONSTRAINT "ProductTypeDefinition_pkey" TO "ProductTypeDefinition_old_pkey";

CREATE TABLE "ProductTypeDefinition" (
    "id" SERIAL NOT NULL,
    "categoryId" INTEGER NOT NULL,
    "type_name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "ProductTypeDefinition_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ProductTypeDefinition_categoryId_type_name_key" ON "ProductTypeDefinition"("categoryId", "type_name");
CREATE INDEX "ProductTypeDefinition_categoryId_sortOrder_idx" ON "ProductTypeDefinition"("categoryId", "sortOrder");

ALTER TABLE "ProductTypeDefinition" ADD CONSTRAINT "ProductTypeDefinition_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ProductCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "ProductTypeDefinition" ("categoryId", "type_name", "sortOrder")
SELECT c."categoryId", o."labelEs", o."sortOrder"
FROM "CategoryAllowedType" c
INNER JOIN "ProductTypeDefinition_old" o ON o."code" = c."typeCode";

ALTER TABLE "Product" ADD COLUMN "typeDefinitionId" INTEGER;

UPDATE "Product" p
SET "typeDefinitionId" = (
    SELECT n."id"
    FROM "ProductTypeDefinition" n
    WHERE n."categoryId" = p."categoryId"
      AND n."type_name" = (
          SELECT o."labelEs" FROM "ProductTypeDefinition_old" o WHERE o."code" = p."type" LIMIT 1
      )
    LIMIT 1
);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "Product" WHERE "typeDefinitionId" IS NULL) THEN
    RAISE EXCEPTION 'Migration failed: Product.typeDefinitionId NULL after backfill';
  END IF;
END $$;

DROP TABLE "CategoryAllowedType";

DROP INDEX IF EXISTS "Product_categoryId_type_idx";
DROP INDEX IF EXISTS "Product_type_idx";

ALTER TABLE "Product" DROP COLUMN "type";

ALTER TABLE "Product" ALTER COLUMN "typeDefinitionId" SET NOT NULL;

ALTER TABLE "Product" ADD CONSTRAINT "Product_typeDefinitionId_fkey" FOREIGN KEY ("typeDefinitionId") REFERENCES "ProductTypeDefinition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "Product_categoryId_typeDefinitionId_idx" ON "Product"("categoryId", "typeDefinitionId");
CREATE INDEX "Product_typeDefinitionId_idx" ON "Product"("typeDefinitionId");

DROP TABLE "ProductTypeDefinition_old";

DROP TYPE "ProductType";
