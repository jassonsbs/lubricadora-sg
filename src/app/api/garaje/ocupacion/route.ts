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

export async function GET(request: Request) {
  const url = new URL(request.url);
  const capacityOverrideRaw = (url.searchParams.get("capacity") ?? "").trim();
  const capacityOverride = capacityOverrideRaw ? Number(capacityOverrideRaw) : null;

  const siteId = await getOrCreateSingleSiteId();

  const [activeSpots, openStays] = await Promise.all([
    garagePrisma.parkingSpot.count({ where: { siteId, isActive: true } }),
    garagePrisma.parkingStay.count({ where: { siteId, status: "OPEN" } }),
  ]);

  const capacity =
    capacityOverride != null && Number.isFinite(capacityOverride) && capacityOverride >= 0
      ? Math.floor(capacityOverride)
      : activeSpots;

  const occupied = openStays;
  const free = Math.max(0, capacity - occupied);

  return NextResponse.json({
    ok: true,
    siteId,
    capacity,
    occupied,
    free,
    source: {
      capacity: capacityOverride != null ? "query" : "parking_spots",
      activeSpots,
    },
    asOf: new Date().toISOString(),
  });
}

