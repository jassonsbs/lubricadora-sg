import { NextResponse } from "next/server";

import { garagePrisma } from "@/lib/prisma-garaje";

function normalizePlate(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const plate = input.trim().toUpperCase().replace(/\s+/g, "");
  if (!plate) return null;
  return plate.replace(/-/g, "");
}

/**
 * Vista previa para recepción: mensualidad del vehículo y estadía OPEN (sin tarifas ni checkout).
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const plate = normalizePlate(url.searchParams.get("plate"));
  if (!plate) {
    return NextResponse.json({ ok: false, error: "plate requerido" }, { status: 400 });
  }

  const now = new Date();

  const v0 = await garagePrisma.garageVehicle.findUnique({
    where: { plate },
    select: { id: true },
  });

  if (v0) {
    await garagePrisma.garageSubscription.updateMany({
      where: { vehicleId: v0.id, status: "ACTIVE", endsAt: { lte: now } },
      data: { status: "EXPIRED" },
    });
  }

  const vehicle = await garagePrisma.garageVehicle.findUnique({
    where: { plate },
    select: {
      id: true,
      plate: true,
      size: true,
      customer: {
        select: { id: true, fullName: true, phone: true, email: true },
      },
      subscriptions: {
        where: { status: "ACTIVE", startsAt: { lte: now }, endsAt: { gt: now } },
        orderBy: { endsAt: "desc" },
        take: 1,
        select: { id: true, startsAt: true, endsAt: true },
      },
    },
  });

  if (!vehicle) {
    return NextResponse.json({
      ok: true,
      plate,
      openStay: null,
      mensualidad: null,
    });
  }

  const openStay = await garagePrisma.parkingStay.findFirst({
    where: { vehicleId: vehicle.id, status: "OPEN" },
    orderBy: { enteredAt: "desc" },
    select: { id: true, enteredAt: true },
  });

  const sub = vehicle.subscriptions[0] ?? null;
  const hasCliente = vehicle.customer != null;

  return NextResponse.json({
    ok: true,
    plate: vehicle.plate,
    vehicleSize: vehicle.size,
    openStay: openStay
      ? { id: openStay.id, enteredAt: openStay.enteredAt.toISOString() }
      : null,
    mensualidad: hasCliente
      ? {
          registradoComoCliente: true,
          nombreCliente: vehicle.customer!.fullName,
          telefono: vehicle.customer!.phone,
          email: vehicle.customer!.email,
          suscripcionActiva: sub
            ? {
                id: sub.id,
                vigenciaDesde: sub.startsAt.toISOString(),
                vigenciaHasta: sub.endsAt.toISOString(),
              }
            : null,
        }
      : {
          registradoComoCliente: false,
          nombreCliente: null,
          telefono: null,
          email: null,
          suscripcionActiva: sub
            ? {
                id: sub.id,
                vigenciaDesde: sub.startsAt.toISOString(),
                vigenciaHasta: sub.endsAt.toISOString(),
              }
            : null,
        },
  });
}
