-- Códigos de barras ficticios (13 dígitos, prefijo 779) para filas sin barcode.
-- Ejecutar: npx prisma db execute --file prisma/sql/backfill_product_barcodes_ficticios.sql --schema prisma/schema.prisma

UPDATE "Product" AS p
SET "barcode" = sub.new_barcode
FROM (
  SELECT
    id,
    '779' || LPAD((ROW_NUMBER() OVER (ORDER BY "createdAt" ASC, id ASC))::text, 10, '0') AS new_barcode
  FROM "Product"
  WHERE "barcode" IS NULL OR TRIM(COALESCE("barcode", '')) = ''
) AS sub
WHERE p.id = sub.id;
