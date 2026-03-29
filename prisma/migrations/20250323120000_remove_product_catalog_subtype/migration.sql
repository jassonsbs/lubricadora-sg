-- Quita subtipos de catálogo: FK en Product y tabla `ProductCatalogSubtype` (si existían).

ALTER TABLE "Product" DROP CONSTRAINT IF EXISTS "Product_catalogSubtypeId_fkey";
DROP INDEX IF EXISTS "Product_catalogSubtypeId_idx";
ALTER TABLE "Product" DROP COLUMN IF EXISTS "catalogSubtypeId";
DROP TABLE IF EXISTS "ProductCatalogSubtype";
