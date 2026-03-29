import { NextResponse } from "next/server";

import { garagePrisma } from "@/lib/prisma-garaje";

function normalizePlate(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const plate = input.trim().toUpperCase().replace(/\s+/g, "");
  if (!plate) return null;
  return plate.replace(/-/g, "");
}

function normalizeText(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const value = input.trim();
  return value.length > 0 ? value : null;
}

function normalizeEmail(input: unknown): string | null {
  const v = normalizeText(input);
  if (!v) return null;
  return v.toLowerCase();
}

function normalizePhone(input: unknown): string | null {
  const v = normalizeText(input);
  if (!v) return null;
  return v.replace(/\s+/g, "");
}

function normalizeVehicleSize(input: unknown): "SMALL" | "MEDIUM" | "LARGE" | null {
  if (input == null || input === "") return null;
  if (typeof input !== "string") return null;
  const v = input.trim().toUpperCase();
  if (v === "SMALL" || v === "MEDIUM" || v === "LARGE") return v;
  return null;
}

type MensualistaItem = {
  vehicle: {
    id: number;
    plate: string;
    size: "SMALL" | "MEDIUM" | "LARGE";
    brand: string | null;
    model: string | null;
    color: string | null;
  };
  customer: {
    id: number;
    fullName: string;
    phone: string | null;
    email: string | null;
  };
  activeSubscription: {
    id: number;
    startsAt: Date;
    endsAt: Date;
    status: "ACTIVE" | "EXPIRED" | "CANCELLED" | "PAUSED";
    ratePlanId: number;
  } | null;
};

function mapMensualista(row: {
  id: number;
  plate: string;
  size: "SMALL" | "MEDIUM" | "LARGE";
  brand: string | null;
  model: string | null;
  color: string | null;
  customer: {
    id: number;
    fullName: string;
    phone: string | null;
    email: string | null;
  } | null;
  subscriptions: Array<{
    id: number;
    startsAt: Date;
    endsAt: Date;
    status: "ACTIVE" | "EXPIRED" | "CANCELLED" | "PAUSED";
    ratePlanId: number;
  }>;
}): MensualistaItem | null {
  if (!row.customer) return null;
  return {
    vehicle: {
      id: row.id,
      plate: row.plate,
      size: row.size,
      brand: row.brand,
      model: row.model,
      color: row.color,
    },
    customer: {
      id: row.customer.id,
      fullName: row.customer.fullName,
      phone: row.customer.phone,
      email: row.customer.email,
    },
    activeSubscription: row.subscriptions[0] ?? null,
  };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const plate = normalizePlate(url.searchParams.get("plate"));
  const q = normalizeText(url.searchParams.get("q"));
  const takeRaw = Number(url.searchParams.get("take") ?? "50");
  const take = Number.isFinite(takeRaw) ? Math.max(1, Math.min(200, Math.floor(takeRaw))) : 50;

  const where = {
    customerId: { not: null as null | number },
    ...(plate ? { plate } : {}),
    ...(q
      ? {
          OR: [
            { plate: { contains: q.toUpperCase() } },
            { customer: { fullName: { contains: q, mode: "insensitive" as const } } },
            { customer: { phone: { contains: q } } },
            { customer: { email: { contains: q, mode: "insensitive" as const } } },
          ],
        }
      : {}),
  };

  const rows = await garagePrisma.garageVehicle.findMany({
    where,
    take,
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      plate: true,
      size: true,
      brand: true,
      model: true,
      color: true,
      customer: {
        select: { id: true, fullName: true, phone: true, email: true },
      },
      subscriptions: {
        where: { status: "ACTIVE", startsAt: { lte: new Date() }, endsAt: { gt: new Date() } },
        orderBy: { endsAt: "desc" },
        take: 1,
        select: { id: true, startsAt: true, endsAt: true, status: true, ratePlanId: true },
      },
    },
  });

  const mensualistas = rows.map(mapMensualista).filter((x): x is MensualistaItem => Boolean(x));

  return NextResponse.json({
    ok: true,
    count: mensualistas.length,
    mensualistas,
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "JSON inválido" }, { status: 400 });
  }

  const plate = normalizePlate((body as { plate?: unknown } | null)?.plate);
  const fullName = normalizeText((body as { fullName?: unknown } | null)?.fullName);
  const phone = normalizePhone((body as { phone?: unknown } | null)?.phone);
  const email = normalizeEmail((body as { email?: unknown } | null)?.email);
  const size = normalizeVehicleSize((body as { size?: unknown } | null)?.size);
  const brand = normalizeText((body as { brand?: unknown } | null)?.brand);
  const model = normalizeText((body as { model?: unknown } | null)?.model);
  const color = normalizeText((body as { color?: unknown } | null)?.color);

  if (!plate) {
    return NextResponse.json({ ok: false, error: "plate requerido" }, { status: 400 });
  }
  if (!fullName) {
    return NextResponse.json({ ok: false, error: "fullName requerido" }, { status: 400 });
  }
  if (!phone && !email) {
    return NextResponse.json(
      { ok: false, error: "Al menos phone o email es requerido" },
      { status: 400 },
    );
  }

  const result = await garagePrisma.$transaction(async (tx) => {
    const vehicle = await tx.garageVehicle.upsert({
      where: { plate },
      create: {
        plate,
        size: size ?? "MEDIUM",
        brand,
        model,
        color,
      },
      update: {
        ...(size ? { size } : {}),
        ...(brand !== null ? { brand } : {}),
        ...(model !== null ? { model } : {}),
        ...(color !== null ? { color } : {}),
      },
      select: { id: true, plate: true, size: true, customerId: true, brand: true, model: true, color: true },
    });

    let customerId = vehicle.customerId ?? null;

    if (customerId == null) {
      const byPhone = phone
        ? await tx.garageCustomer.findFirst({
            where: { phone },
            orderBy: { id: "asc" },
            select: { id: true },
          })
        : null;
      const byEmail =
        !byPhone && email
          ? await tx.garageCustomer.findFirst({
              where: { email },
              orderBy: { id: "asc" },
              select: { id: true },
            })
          : null;

      customerId = byPhone?.id ?? byEmail?.id ?? null;
    }

    const customer =
      customerId != null
        ? await tx.garageCustomer.update({
            where: { id: customerId },
            data: {
              fullName,
              ...(phone !== null ? { phone } : {}),
              ...(email !== null ? { email } : {}),
            },
            select: { id: true, fullName: true, phone: true, email: true },
          })
        : await tx.garageCustomer.create({
            data: {
              fullName,
              phone,
              email,
            },
            select: { id: true, fullName: true, phone: true, email: true },
          });

    const linkedVehicle = await tx.garageVehicle.update({
      where: { id: vehicle.id },
      data: { customerId: customer.id },
      select: {
        id: true,
        plate: true,
        size: true,
        brand: true,
        model: true,
        color: true,
        subscriptions: {
          where: { status: "ACTIVE", startsAt: { lte: new Date() }, endsAt: { gt: new Date() } },
          orderBy: { endsAt: "desc" },
          take: 1,
          select: { id: true, startsAt: true, endsAt: true, status: true, ratePlanId: true },
        },
      },
    });

    return {
      customer,
      vehicle: linkedVehicle,
    };
  });

  return NextResponse.json({
    ok: true,
    mensualista: {
      customer: result.customer,
      vehicle: {
        id: result.vehicle.id,
        plate: result.vehicle.plate,
        size: result.vehicle.size,
        brand: result.vehicle.brand,
        model: result.vehicle.model,
        color: result.vehicle.color,
      },
      activeSubscription: result.vehicle.subscriptions[0] ?? null,
    },
  });
}

