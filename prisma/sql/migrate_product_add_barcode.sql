-- Adds a dedicated barcode field to Product.
-- Note: this project uses legacy/manual SQL migrations via `prisma db execute --file ...`

ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "barcode" TEXT;

-- Allow multiple NULLs (Postgres unique indexes permit that).
CREATE UNIQUE INDEX IF NOT EXISTS "Product_barcode_key" ON "Product" ("barcode");

