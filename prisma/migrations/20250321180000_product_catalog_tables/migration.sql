-- Catálogo: categorías, definición de tipos y matriz categoría↔tipo.
-- Backfill: columna legada `Product.category` (texto) -> `ProductCategory` + `categoryId`.

CREATE TABLE "ProductCategory" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "labelEs" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ProductCategory_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ProductCategory_code_key" ON "ProductCategory"("code");
CREATE INDEX "ProductCategory_sortOrder_idx" ON "ProductCategory"("sortOrder");

CREATE TABLE "ProductTypeDefinition" (
    "id" SERIAL NOT NULL,
    "code" "ProductType" NOT NULL,
    "labelEs" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ProductTypeDefinition_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ProductTypeDefinition_code_key" ON "ProductTypeDefinition"("code");
CREATE INDEX "ProductTypeDefinition_sortOrder_idx" ON "ProductTypeDefinition"("sortOrder");

CREATE TABLE "CategoryAllowedType" (
    "categoryId" INTEGER NOT NULL,
    "typeCode" "ProductType" NOT NULL,

    CONSTRAINT "CategoryAllowedType_pkey" PRIMARY KEY ("categoryId","typeCode")
);

CREATE INDEX "CategoryAllowedType_typeCode_idx" ON "CategoryAllowedType"("typeCode");

ALTER TABLE "CategoryAllowedType" ADD CONSTRAINT "CategoryAllowedType_categoryId_fkey"
  FOREIGN KEY ("categoryId") REFERENCES "ProductCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CategoryAllowedType" ADD CONSTRAINT "CategoryAllowedType_typeCode_fkey"
  FOREIGN KEY ("typeCode") REFERENCES "ProductTypeDefinition"("code") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "ProductTypeDefinition" ("code", "labelEs", "sortOrder") VALUES
  ('LUBRICANT', 'Lubricante', 10),
  ('FILTER', 'Filtro', 20),
  ('SPARK_PLUG', 'Bujía', 30),
  ('HARDWARE', 'Herraje / perno', 40),
  ('ELECTRICAL', 'Eléctrico', 50),
  ('CHEMICAL', 'Químico', 60),
  ('SERVICE', 'Servicio', 70),
  ('GENERAL_PART', 'Repuesto general', 80);

INSERT INTO "ProductCategory" ("code", "labelEs", "sortOrder") VALUES
  ('GENERAL', 'General', 5),
  ('LUBRICANTES', 'Lubricantes', 10),
  ('FILTROS', 'Filtros', 20),
  ('PERNOS', 'Pernos y fijaciones', 30),
  ('ADDITIVE_CHEMICAL', 'Aditivos', 40),
  ('SPARE_PART', 'Repuestos', 50),
  ('ELECTRICO', 'Eléctrico', 55),
  ('CLEANING', 'Limpieza', 60),
  ('SERVICE', 'Servicio', 70);

INSERT INTO "CategoryAllowedType" ("categoryId", "typeCode")
SELECT (SELECT id FROM "ProductCategory" WHERE code = 'GENERAL' LIMIT 1), u
FROM unnest(ARRAY[
  'LUBRICANT'::"ProductType",
  'FILTER'::"ProductType",
  'SPARK_PLUG'::"ProductType",
  'HARDWARE'::"ProductType",
  'ELECTRICAL'::"ProductType",
  'CHEMICAL'::"ProductType",
  'SERVICE'::"ProductType",
  'GENERAL_PART'::"ProductType"
]) AS u;

INSERT INTO "CategoryAllowedType" ("categoryId", "typeCode")
SELECT (SELECT id FROM "ProductCategory" WHERE code = 'LUBRICANTES' LIMIT 1), u
FROM unnest(ARRAY['LUBRICANT'::"ProductType", 'GENERAL_PART'::"ProductType"]) AS u;

INSERT INTO "CategoryAllowedType" ("categoryId", "typeCode")
SELECT (SELECT id FROM "ProductCategory" WHERE code = 'FILTROS' LIMIT 1), u
FROM unnest(ARRAY['FILTER'::"ProductType", 'GENERAL_PART'::"ProductType"]) AS u;

INSERT INTO "CategoryAllowedType" ("categoryId", "typeCode")
SELECT (SELECT id FROM "ProductCategory" WHERE code = 'PERNOS' LIMIT 1), u
FROM unnest(ARRAY['HARDWARE'::"ProductType", 'GENERAL_PART'::"ProductType"]) AS u;

INSERT INTO "CategoryAllowedType" ("categoryId", "typeCode")
SELECT (SELECT id FROM "ProductCategory" WHERE code = 'ADDITIVE_CHEMICAL' LIMIT 1), u
FROM unnest(ARRAY['CHEMICAL'::"ProductType"]) AS u;

INSERT INTO "CategoryAllowedType" ("categoryId", "typeCode")
SELECT (SELECT id FROM "ProductCategory" WHERE code = 'SPARE_PART' LIMIT 1), u
FROM unnest(ARRAY['GENERAL_PART'::"ProductType", 'SPARK_PLUG'::"ProductType"]) AS u;

INSERT INTO "CategoryAllowedType" ("categoryId", "typeCode")
SELECT (SELECT id FROM "ProductCategory" WHERE code = 'ELECTRICO' LIMIT 1), u
FROM unnest(ARRAY['ELECTRICAL'::"ProductType", 'GENERAL_PART'::"ProductType"]) AS u;

INSERT INTO "CategoryAllowedType" ("categoryId", "typeCode")
SELECT (SELECT id FROM "ProductCategory" WHERE code = 'CLEANING' LIMIT 1), u
FROM unnest(ARRAY['GENERAL_PART'::"ProductType", 'CHEMICAL'::"ProductType"]) AS u;

INSERT INTO "CategoryAllowedType" ("categoryId", "typeCode")
SELECT (SELECT id FROM "ProductCategory" WHERE code = 'SERVICE' LIMIT 1), u
FROM unnest(ARRAY['SERVICE'::"ProductType"]) AS u;

ALTER TABLE "Product" ADD COLUMN "categoryId" INTEGER;

UPDATE "Product" p
SET "categoryId" = c.id
FROM "ProductCategory" c
WHERE p."category" = c."labelEs";

UPDATE "Product" p
SET "categoryId" = (SELECT id FROM "ProductCategory" WHERE code = 'GENERAL' LIMIT 1)
WHERE p."categoryId" IS NULL;

ALTER TABLE "Product" ALTER COLUMN "categoryId" SET NOT NULL;

ALTER TABLE "Product" ADD CONSTRAINT "Product_categoryId_fkey"
  FOREIGN KEY ("categoryId") REFERENCES "ProductCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

DROP INDEX IF EXISTS "Product_category_type_idx";

ALTER TABLE "Product" DROP COLUMN "category";

CREATE INDEX "Product_categoryId_type_idx" ON "Product"("categoryId", "type");
