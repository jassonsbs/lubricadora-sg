-- Subtipos de catálogo por categoría (`ProductCatalogSubtype`) y FK en `Product`.

CREATE TABLE "ProductCatalogSubtype" (
    "id" SERIAL NOT NULL,
    "categoryId" INTEGER NOT NULL,
    "labelEs" TEXT NOT NULL,
    "productType" "ProductType" NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ProductCatalogSubtype_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ProductCatalogSubtype_categoryId_labelEs_key" ON "ProductCatalogSubtype"("categoryId", "labelEs");
CREATE INDEX "ProductCatalogSubtype_categoryId_sortOrder_idx" ON "ProductCatalogSubtype"("categoryId", "sortOrder");

ALTER TABLE "ProductCatalogSubtype" ADD CONSTRAINT "ProductCatalogSubtype_categoryId_fkey"
  FOREIGN KEY ("categoryId") REFERENCES "ProductCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "ProductCatalogSubtype" ("categoryId", "labelEs", "productType", "sortOrder")
SELECT c.id, x.label, x.pt::"ProductType", x.so
FROM "ProductCategory" c
JOIN (VALUES
  ('GENERAL', 'Sin clasificar', 'GENERAL_PART', 10),
  ('LUBRICANTES', 'Motor Sintético', 'LUBRICANT', 10),
  ('LUBRICANTES', 'Motor Semisintético', 'LUBRICANT', 20),
  ('LUBRICANTES', 'Motor Mineral', 'LUBRICANT', 30),
  ('LUBRICANTES', 'Motor Diesel', 'LUBRICANT', 40),
  ('LUBRICANTES', 'Caja (Manual / Valvulina)', 'LUBRICANT', 50),
  ('LUBRICANTES', 'Transmisión (Automática / ATF)', 'LUBRICANT', 60),
  ('LUBRICANTES', 'Corona (Diferencial)', 'LUBRICANT', 70),
  ('LUBRICANTES', 'Dirección (Hidráulico)', 'LUBRICANT', 80),
  ('LUBRICANTES', 'Grasa (Chasis / Rodamientos)', 'LUBRICANT', 90),
  ('FILTROS', 'Filtro de Aceite (Blindado/Sellado)', 'FILTER', 10),
  ('FILTROS', 'Filtro de Aceite (Elemento/Cartucho)', 'FILTER', 20),
  ('FILTROS', 'Filtro de Aire (Motor)', 'FILTER', 30),
  ('FILTROS', 'Filtro de Aire (Cabina/AC)', 'FILTER', 40),
  ('FILTROS', 'Filtro de Combustible (Gasolina)', 'FILTER', 50),
  ('FILTROS', 'Filtro de Combustible (Diesel/Trampa)', 'FILTER', 60),
  ('ADDITIVE_CHEMICAL', 'Limpiador de Inyectores', 'CHEMICAL', 10),
  ('ADDITIVE_CHEMICAL', 'Limpiador Interno (Engine Flush)', 'CHEMICAL', 20),
  ('ADDITIVE_CHEMICAL', 'Refrigerante / Anticongelante (G11, G12, G13)', 'CHEMICAL', 30),
  ('ADDITIVE_CHEMICAL', 'Líquido de Frenos (DOT 3, DOT 4)', 'CHEMICAL', 40),
  ('ADDITIVE_CHEMICAL', 'Limpia Parabrisas (Concentrado)', 'CHEMICAL', 50),
  ('ADDITIVE_CHEMICAL', 'Limpia Carburadores / Cuerpo de Aceleración', 'CHEMICAL', 60),
  ('ADDITIVE_CHEMICAL', 'Aflojatodo / Penetrante', 'CHEMICAL', 70),
  ('PERNOS', 'Perno de Cárter (Tapón de Aceite)', 'HARDWARE', 10),
  ('PERNOS', 'Arandela de Cobre', 'HARDWARE', 20),
  ('PERNOS', 'Arandela de Aluminio / Goma', 'HARDWARE', 30),
  ('PERNOS', 'Pernos de Llanta', 'HARDWARE', 40),
  ('PERNOS', 'Abrazaderas Metálicas', 'HARDWARE', 50),
  ('PERNOS', 'Tornillería General', 'HARDWARE', 60),
  ('SPARE_PART', 'Bujías (Cobre, Iridium, Platino)', 'SPARK_PLUG', 10),
  ('SPARE_PART', 'Pastillas de Freno', 'GENERAL_PART', 20),
  ('SPARE_PART', 'Bandas / Correas (Alternador/AC)', 'GENERAL_PART', 30),
  ('ELECTRICO', 'Focos / Iluminación (H1, H4, H7, LED)', 'ELECTRICAL', 10),
  ('ELECTRICO', 'Fusibles Automotrices', 'ELECTRICAL', 20),
  ('ELECTRICO', 'Relés y conmutación (12V)', 'ELECTRICAL', 30),
  ('ELECTRICO', 'Baterías', 'ELECTRICAL', 40),
  ('ELECTRICO', 'Bornes de Batería', 'ELECTRICAL', 50),
  ('ELECTRICO', 'Cables y arnés eléctrico', 'ELECTRICAL', 60),
  ('ELECTRICO', 'Alternador / motor de arranque', 'ELECTRICAL', 70),
  ('ELECTRICO', 'Sensores eléctricos', 'ELECTRICAL', 80),
  ('CLEANING', 'Shampoo para Carrocería', 'CHEMICAL', 10),
  ('CLEANING', 'Cera (Líquida o Pasta)', 'CHEMICAL', 20),
  ('CLEANING', 'Abrillantador de Llantas / Tableros', 'CHEMICAL', 30),
  ('CLEANING', 'Ambientadores', 'CHEMICAL', 40),
  ('CLEANING', 'Plumillas Limpiaparabrisas', 'GENERAL_PART', 50),
  ('CLEANING', 'Paños de Microfibra', 'GENERAL_PART', 60),
  ('SERVICE', 'Mano de Obra Cambio Aceite', 'SERVICE', 10),
  ('SERVICE', 'Lavado Express (Solo Exterior)', 'SERVICE', 20),
  ('SERVICE', 'Lavado Completo (Chasis, Motor y Carrocería)', 'SERVICE', 30),
  ('SERVICE', 'Engrase General de Chasis', 'SERVICE', 40),
  ('SERVICE', 'Limpieza de Inyectores (Laboratorio)', 'SERVICE', 50),
  ('SERVICE', 'ABC de Frenos', 'SERVICE', 60),
  ('SERVICE', 'Chequeo Preventivo 10 Puntos', 'SERVICE', 70)
) AS x(code, label, pt, so) ON c.code = x.code;

ALTER TABLE "Product" ADD COLUMN "catalogSubtypeId" INTEGER;

UPDATE "Product" p
SET "catalogSubtypeId" = s.id
FROM "ProductCatalogSubtype" s
WHERE s."categoryId" = p."categoryId"
  AND s."labelEs" = (p."attributes"->>'subtype');

UPDATE "Product" p
SET "catalogSubtypeId" = (
  SELECT s.id
  FROM "ProductCatalogSubtype" s
  WHERE s."categoryId" = p."categoryId"
  ORDER BY s."sortOrder" ASC
  LIMIT 1
)
WHERE p."catalogSubtypeId" IS NULL;

ALTER TABLE "Product" ALTER COLUMN "catalogSubtypeId" SET NOT NULL;

ALTER TABLE "Product" ADD CONSTRAINT "Product_catalogSubtypeId_fkey"
  FOREIGN KEY ("catalogSubtypeId") REFERENCES "ProductCatalogSubtype"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "Product_catalogSubtypeId_idx" ON "Product"("catalogSubtypeId");
