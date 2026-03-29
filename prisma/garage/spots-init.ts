import { PrismaClient } from ".prisma/client-garage";

const prisma = new PrismaClient();

function buildSpotCodes(prefix: string, count: number): string[] {
  const safePrefix = prefix.trim().toUpperCase();
  const n = Math.max(0, Math.floor(count));
  const width = String(n).length <= 2 ? 2 : String(n).length;
  return Array.from({ length: n }, (_, i) => `${safePrefix}${String(i + 1).padStart(width, "0")}`);
}

async function getOrCreateSingleSiteId(): Promise<number> {
  const existing = await prisma.garageSite.findFirst({
    where: { isActive: true },
    orderBy: { id: "asc" },
    select: { id: true },
  });
  if (existing) return existing.id;

  const created = await prisma.garageSite.create({
    data: { name: "Sede Única", isActive: true },
    select: { id: true },
  });
  return created.id;
}

async function main() {
  const siteId = await getOrCreateSingleSiteId();
  const codes = buildSpotCodes("LSG", 40);

  await prisma.parkingSpot.createMany({
    data: codes.map((code) => ({ siteId, code, isActive: true })),
    skipDuplicates: true,
  });
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (e) => {
    await prisma.$disconnect();
    // eslint-disable-next-line no-console
    console.error(e);
    process.exit(1);
  });

