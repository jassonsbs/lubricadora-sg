-- ProductCategory: una sola columna de nombre en español (`nombre_categoria`), sin `code` ni `labelEs`.

ALTER TABLE "ProductCategory" ADD COLUMN "nombre_categoria" TEXT;

UPDATE "ProductCategory" SET "nombre_categoria" = "labelEs";

DROP INDEX "ProductCategory_code_key";

ALTER TABLE "ProductCategory" DROP COLUMN "code";
ALTER TABLE "ProductCategory" DROP COLUMN "labelEs";

ALTER TABLE "ProductCategory" ALTER COLUMN "nombre_categoria" SET NOT NULL;

CREATE UNIQUE INDEX "ProductCategory_nombre_categoria_key" ON "ProductCategory"("nombre_categoria");
