-- Tabla de tipos de producto: ProductTypeDefinition → TypeProduct (name_type_product, position).

ALTER TABLE "Product" DROP CONSTRAINT IF EXISTS "Product_typeDefinitionId_fkey";

ALTER TABLE "ProductTypeDefinition" RENAME TO "TypeProduct";

ALTER TABLE "TypeProduct" RENAME CONSTRAINT "ProductTypeDefinition_pkey" TO "TypeProduct_pkey";
ALTER TABLE "TypeProduct" RENAME CONSTRAINT "ProductTypeDefinition_categoryId_fkey" TO "TypeProduct_categoryId_fkey";

ALTER TABLE "TypeProduct" RENAME COLUMN "type_name" TO "name_type_product";
ALTER TABLE "TypeProduct" RENAME COLUMN "sortOrder" TO "position";

ALTER INDEX "ProductTypeDefinition_categoryId_type_name_key" RENAME TO "TypeProduct_categoryId_name_type_product_key";

DROP INDEX IF EXISTS "ProductTypeDefinition_categoryId_sortOrder_idx";
CREATE INDEX "TypeProduct_categoryId_position_idx" ON "TypeProduct"("categoryId", "position");

ALTER TABLE "Product" RENAME COLUMN "typeDefinitionId" TO "typeProductId";

ALTER TABLE "Product" ADD CONSTRAINT "Product_typeProductId_fkey" FOREIGN KEY ("typeProductId") REFERENCES "TypeProduct"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

DROP INDEX IF EXISTS "Product_typeDefinitionId_idx";
DROP INDEX IF EXISTS "Product_categoryId_typeDefinitionId_idx";
CREATE INDEX "Product_typeProductId_idx" ON "Product"("typeProductId");
CREATE INDEX "Product_categoryId_typeProductId_idx" ON "Product"("categoryId", "typeProductId");
