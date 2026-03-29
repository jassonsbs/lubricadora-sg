import { NextResponse } from "next/server";

import { garagePrisma } from "@/lib/prisma-garaje";

function normalizePlate(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const plate = input.trim().toUpperCase().replace(/\s+/g, "");
  if (!plate) return null;
  return plate.replace(/-/g, "");
}

function usd(v: number | { toNumber(): number } | null | undefined): number {
  if (v == null) return 0;
  if (typeof v === "number") return v;
  return v.toNumber();
}

type SubscriptionPaymentRow = {
  id: string;
  createdAt: Date;
  method: string;
  amountUsd: unknown;
  currency: string;
  reference: string | null;
  period: string;
};

/** Cobros de estadía (salida) + pagos de renovación de suscripción para una placa. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const plate = normalizePlate(url.searchParams.get("plate"));
  if (!plate) {
    return NextResponse.json({ ok: false, error: "plate requerido" }, { status: 400 });
  }

  try {
    const vehicle = await garagePrisma.garageVehicle.findUnique({
      where: { plate },
      select: { id: true, plate: true },
    });
    if (!vehicle) {
      return NextResponse.json({
        ok: true,
        plate,
        items: [] as Array<Record<string, unknown>>,
      });
    }

    const parkingRows = await garagePrisma.parkingPayment.findMany({
      where: { stay: { vehicleId: vehicle.id } },
      orderBy: { createdAt: "desc" },
      take: 150,
      select: {
        id: true,
        createdAt: true,
        method: true,
        amountUsd: true,
        currency: true,
        reference: true,
        stay: {
          select: {
            ticketId: true,
            enteredAt: true,
            exitedAt: true,
          },
        },
      },
    });

    let subscriptionRows: SubscriptionPaymentRow[] = [];
    try {
      subscriptionRows = await garagePrisma.garageSubscriptionPayment.findMany({
        where: { vehicleId: vehicle.id },
        orderBy: { createdAt: "desc" },
        take: 150,
        select: {
          id: true,
          createdAt: true,
          method: true,
          amountUsd: true,
          currency: true,
          reference: true,
          period: true,
        },
      });
    } catch (subErr) {
      console.error("[historial-pagos] GarageSubscriptionPayment no disponible:", subErr);
    }

  type Item = {
    kind: "parking" | "subscription";
    id: string;
    createdAt: string;
    amountUsd: number;
    method: string;
    currency: string;
    reference: string | null;
    detail: string;
  };

  const items: Item[] = [];

  for (const p of parkingRows) {
    const ticket = p.stay.ticketId ?? "—";
    const exited = p.stay.exitedAt
      ? `Salida · ticket ${ticket}`
      : `Estadía · ticket ${ticket}`;
    items.push({
      kind: "parking",
      id: p.id,
      createdAt: p.createdAt.toISOString(),
      amountUsd: usd(p.amountUsd),
      method: p.method,
      currency: p.currency,
      reference: p.reference,
      detail: exited,
    });
  }

  for (const s of subscriptionRows) {
    const label = s.period === "WEEK" ? "Renovación semanal" : "Renovación mensual";
    items.push({
      kind: "subscription",
      id: s.id,
      createdAt: s.createdAt.toISOString(),
      amountUsd: usd(s.amountUsd),
      method: s.method,
      currency: s.currency,
      reference: s.reference,
      detail: label,
    });
  }

  items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return NextResponse.json({
      ok: true,
      plate: vehicle.plate,
      items: items.slice(0, 200),
    });
  } catch (e) {
    console.error("[historial-pagos]", e);
    return NextResponse.json(
      {
        ok: false,
        error:
          "No se pudo cargar el historial. Comprueba la conexión a la base de datos o ejecuta las migraciones del garaje.",
      },
      { status: 500 },
    );
  }
}
