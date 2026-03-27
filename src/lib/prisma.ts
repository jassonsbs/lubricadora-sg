import { PrismaClient } from "@prisma/client";
import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * En dev, invalida el singleton si cambió `schema.prisma` o se ejecutó `prisma generate`
 * de nuevo. Si no, Next puede seguir usando un `PrismaClient` viejo que espera tipos
 * distintos a la BD (p. ej. `id` String vs int en Postgres).
 */
function devPrismaCacheKey(): string | null {
  if (process.env.NODE_ENV === "production") return null;
  try {
    const root = process.cwd();
    const schemaBuf = readFileSync(join(root, "prisma/schema.prisma"));
    const schemaH = createHash("sha256").update(schemaBuf).digest("hex").slice(0, 12);
    const clientJs = join(root, "node_modules/.prisma/client/index.js");
    const mtime = statSync(clientJs).mtimeMs;
    return `${schemaH}:${mtime}`;
  } catch {
    return null;
  }
}

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  prismaDevCacheKey?: string | null;
};

function getPrisma(): PrismaClient {
  const key = devPrismaCacheKey();
  if (key != null) {
    if (globalForPrisma.prisma && globalForPrisma.prismaDevCacheKey !== key) {
      void globalForPrisma.prisma.$disconnect();
      globalForPrisma.prisma = undefined;
    }
    if (!globalForPrisma.prisma) {
      globalForPrisma.prisma = new PrismaClient();
      globalForPrisma.prismaDevCacheKey = key;
    }
    return globalForPrisma.prisma;
  }

  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = new PrismaClient();
  }
  return globalForPrisma.prisma;
}

export const prisma = getPrisma();
