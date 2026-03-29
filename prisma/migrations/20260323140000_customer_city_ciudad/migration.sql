-- Ciudad del cliente (columna `ciudad` en BD, campo Prisma `city`).
ALTER TABLE "Customer" ADD COLUMN IF NOT EXISTS "ciudad" TEXT;
