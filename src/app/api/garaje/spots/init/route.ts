import { NextResponse } from "next/server";

import { garagePrisma } from "@/lib/prisma-garaje";

async function getOrCreateSingleSiteId(): Promise<number> {
  const existing = await garagePrisma.garageSite.findFirst({
    where: { isActive: true },
    orderBy: { id: "asc" },
    select: { id: true },
  });
  if (existing) return existing.id;

  const created = await garagePrisma.garageSite.create({
    data: { name: "Sede Única", isActive: true },
    select: { id: true },
  });
  return created.id;
}

function buildSpotCodes(prefix: string, count: number): string[] {
  const safePrefix = prefix.trim().toUpperCase();
  const n = Math.max(0, Math.floor(count));
  const width = String(n).length <= 2 ? 2 : String(n).length;
  return Array.from({ length: n }, (_, i) => `${safePrefix}${String(i + 1).padStart(width, "0")}`);
}

export async function POST(request: Request) {
  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const prefix =
    typeof (body as { prefix?: unknown } | null)?.prefix === "string"
      ? ((body as { prefix?: unknown } | null)?.prefix as string)
      : "LSG";
  const countRaw = (body as { count?: unknown } | null)?.count;
  const count =
    typeof countRaw === "number" && Number.isFinite(countRaw) ? countRaw : 40;

  const siteId = await getOrCreateSingleSiteId();
  const codes = buildSpotCodes(prefix, count);

  if (codes.length === 0) {
    return NextResponse.json({ ok: false, error: "count debe ser > 0" }, { status: 400 });
  }

  const existing = await garagePrisma.parkingSpot.count({ where: { siteId } });

  const result = await garagePrisma.parkingSpot.createMany({
    data: codes.map((code) => ({ siteId, code, isActive: true })),
    skipDuplicates: true,
  });

  const totalNow = await garagePrisma.parkingSpot.count({ where: { siteId } });

  return NextResponse.json({
    ok: true,
    siteId,
    prefix: prefix.trim().toUpperCase(),
    requested: codes.length,
    created: result.count,
    existedBefore: existing,
    totalNow,
    sample: codes.slice(0, 3).concat(codes.length > 3 ? ["..."] : []).concat(codes.slice(-2)),
  });
}

