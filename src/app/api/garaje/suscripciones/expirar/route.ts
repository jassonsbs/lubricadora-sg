import { NextResponse } from "next/server";

import { garagePrisma } from "@/lib/prisma-garaje";

function normalizePlate(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const plate = input.trim().toUpperCase().replace(/\s+/g, "");
  if (!plate) return null;
  return plate.replace(/-/g, "");
}

export async function POST(request: Request) {
  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const plate = normalizePlate((body as { plate?: unknown } | null)?.plate);
  const now = new Date();

  let vehicleId: number | undefined;
  if (plate) {
    const vehicle = await garagePrisma.garageVehicle.findUnique({
      where: { plate },
      select: { id: true },
    });
    if (!vehicle) {
      return NextResponse.json({ ok: false, error: "Vehículo no existe" }, { status: 404 });
    }
    vehicleId = vehicle.id;
  }

  const result = await garagePrisma.garageSubscription.updateMany({
    where: {
      status: "ACTIVE",
      endsAt: { lte: now },
      ...(vehicleId != null ? { vehicleId } : {}),
    },
    data: { status: "EXPIRED" },
  });

  return NextResponse.json({
    ok: true,
    asOf: now.toISOString(),
    scope: plate ? { plate } : { all: true },
    expiredCount: result.count,
  });
}

