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

/**
 * En desarrollo, no podemos hacer `export const prisma = getPrisma()` una sola vez: con HMR
 * el módulo puede no reevaluarse tras `prisma generate` y el singleton quedaría con el
 * DMMF viejo → PrismaClientValidationError (p. ej. campos de relación renombrados).
 * El Proxy delega cada acceso a `getPrisma()`, que sí compara la clave schema+cliente.
 */
function prismaProxy(): PrismaClient {
  return new Proxy({} as PrismaClient, {
    get(_target, prop, _receiver) {
      const client = getPrisma();
      const value = Reflect.get(client, prop, client);
      return typeof value === "function" ? value.bind(client) : value;
    },
  });
}

export const prisma: PrismaClient =
  process.env.NODE_ENV === "production" ? getPrisma() : prismaProxy();
