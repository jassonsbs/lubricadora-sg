import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { PrismaClient as GaragePrismaClient } from ".prisma/client-garage";

function devPrismaCacheKeyGaraje(): string | null {
  if (process.env.NODE_ENV === "production") return null;
  try {
    const root = process.cwd();
    const schemaBuf = readFileSync(join(root, "prisma/garage/schema.prisma"));
    const schemaH = createHash("sha256").update(schemaBuf).digest("hex").slice(0, 12);
    const clientJs = join(root, "node_modules/.prisma/client-garage/index.js");
    const mtime = statSync(clientJs).mtimeMs;
    return `${schemaH}:${mtime}`;
  } catch {
    return null;
  }
}

const globalForGaragePrisma = globalThis as unknown as {
  garagePrisma?: GaragePrismaClient;
  garagePrismaDevCacheKey?: string | null;
};

function getGaragePrisma(): GaragePrismaClient {
  const key = devPrismaCacheKeyGaraje();
  if (key != null) {
    if (
      globalForGaragePrisma.garagePrisma &&
      globalForGaragePrisma.garagePrismaDevCacheKey !== key
    ) {
      void globalForGaragePrisma.garagePrisma.$disconnect();
      globalForGaragePrisma.garagePrisma = undefined;
    }
    if (!globalForGaragePrisma.garagePrisma) {
      globalForGaragePrisma.garagePrisma = new GaragePrismaClient();
      globalForGaragePrisma.garagePrismaDevCacheKey = key;
    }
    return globalForGaragePrisma.garagePrisma;
  }

  if (!globalForGaragePrisma.garagePrisma) {
    globalForGaragePrisma.garagePrisma = new GaragePrismaClient();
  }
  return globalForGaragePrisma.garagePrisma;
}

function garagePrismaProxy(): GaragePrismaClient {
  return new Proxy({} as GaragePrismaClient, {
    get(_target, prop, _receiver) {
      const client = getGaragePrisma();
      const value = Reflect.get(client, prop, client);
      return typeof value === "function" ? value.bind(client) : value;
    },
  });
}

export const garagePrisma: GaragePrismaClient =
  process.env.NODE_ENV === "production" ? getGaragePrisma() : garagePrismaProxy();

