-- ProductCategory: columna `nombre_categoria` → `category_name` (inglés).

ALTER TABLE "ProductCategory" RENAME COLUMN "nombre_categoria" TO "category_name";

ALTER INDEX "ProductCategory_nombre_categoria_key" RENAME TO "ProductCategory_category_name_key";
