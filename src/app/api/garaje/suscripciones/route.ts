import { NextResponse } from "next/server";

import { garagePrisma } from "@/lib/prisma-garaje";

type Period = "WEEK" | "MONTH";

function normalizePlate(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const plate = input.trim().toUpperCase().replace(/\s+/g, "");
  if (!plate) return null;
  return plate.replace(/-/g, "");
}

function parsePeriod(input: unknown): Period | null {
  if (typeof input !== "string") return null;
  const v = input.trim().toUpperCase();
  if (v === "WEEK" || v === "MONTH") return v;
  return null;
}

function addDays(base: Date, days: number): Date {
  return new Date(base.getTime() + days * 24 * 60 * 60 * 1000);
}

async function getDefaultRatePlanId(): Promise<number | null> {
  const byCode = await garagePrisma.ratePlan.findUnique({
    where: { code: "DEFAULT" },
    select: { id: true },
  });
  if (byCode) return byCode.id;

  const firstActive = await garagePrisma.ratePlan.findFirst({
    where: { isActive: true },
    orderBy: { id: "asc" },
    select: { id: true },
  });
  return firstActive?.id ?? null;
}

async function hasRuleForPeriod(params: {
  ratePlanId: number;
  period: Period;
  vehicleSize: "SMALL" | "MEDIUM" | "LARGE";
}): Promise<boolean> {
  const kind = params.period === "WEEK" ? "WEEK_PASS" : "MONTH_PASS";
  const rule = await garagePrisma.rateRule.findFirst({
    where: {
      ratePlanId: params.ratePlanId,
      kind,
      isActive: true,
      OR: [{ vehicleSize: params.vehicleSize }, { vehicleSize: null }],
    },
    select: { id: true },
  });
  return Boolean(rule);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const plate = normalizePlate(url.searchParams.get("plate"));
  if (!plate) {
    return NextResponse.json({ ok: false, error: "plate requerido" }, { status: 400 });
  }

  const vehicle = await garagePrisma.garageVehicle.upsert({
    where: { plate },
    create: { plate, size: "MEDIUM" },
    update: {},
    select: { id: true, plate: true, size: true, customerId: true },
  });

  const now = new Date();
  await garagePrisma.garageSubscription.updateMany({
    where: { vehicleId: vehicle.id, status: "ACTIVE", endsAt: { lte: now } },
    data: { status: "EXPIRED" },
  });

  const subs = await garagePrisma.garageSubscription.findMany({
    where: { vehicleId: vehicle.id },
    orderBy: { endsAt: "desc" },
    select: {
      id: true,
      status: true,
      startsAt: true,
      endsAt: true,
      cutoffAt: true,
      ratePlanId: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  const active = subs.find((s) => s.status === "ACTIVE" && s.endsAt > now) ?? null;

  return NextResponse.json({
    ok: true,
    vehicle,
    active,
    subscriptions: subs,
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
  const period = parsePeriod((body as { period?: unknown } | null)?.period);

  if (!plate) {
    return NextResponse.json({ ok: false, error: "plate requerido" }, { status: 400 });
  }
  if (!period) {
    return NextResponse.json({ ok: false, error: "period requerido (WEEK|MONTH)" }, { status: 400 });
  }

  const vehicle = await garagePrisma.garageVehicle.upsert({
    where: { plate },
    create: { plate, size: "MEDIUM" },
    update: {},
    select: { id: true, plate: true, size: true, customerId: true },
  });

  const ratePlanId = await getDefaultRatePlanId();
  if (!ratePlanId) {
    return NextResponse.json(
      { ok: false, error: "No existe RatePlan activo para suscripción" },
      { status: 400 },
    );
  }

  const hasRule = await hasRuleForPeriod({
    ratePlanId,
    period,
    vehicleSize: vehicle.size,
  });
  if (!hasRule) {
    return NextResponse.json(
      { ok: false, error: `No hay regla activa para ${period} y tamaño ${vehicle.size}` },
      { status: 400 },
    );
  }

  const now = new Date();
  await garagePrisma.garageSubscription.updateMany({
    where: { vehicleId: vehicle.id, status: "ACTIVE", endsAt: { lte: now } },
    data: { status: "EXPIRED" },
  });

  const active = await garagePrisma.garageSubscription.findFirst({
    where: {
      vehicleId: vehicle.id,
      ratePlanId,
      status: "ACTIVE",
      startsAt: { lte: now },
      endsAt: { gt: now },
    },
    orderBy: { endsAt: "desc" },
    select: { id: true, startsAt: true, endsAt: true },
  });
  if (active) {
    return NextResponse.json(
      { ok: false, error: "Ya existe una suscripción activa para esta placa", active },
      { status: 409 },
    );
  }

  const startsAtRaw = (body as { startsAt?: unknown } | null)?.startsAt;
  const startsAt =
    typeof startsAtRaw === "string" && !Number.isNaN(new Date(startsAtRaw).getTime())
      ? new Date(startsAtRaw)
      : now;

  const days = period === "WEEK" ? 7 : 30;
  const endsAt = addDays(startsAt, days);

  const created = await garagePrisma.garageSubscription.create({
    data: {
      ratePlanId,
      vehicleId: vehicle.id,
      customerId: vehicle.customerId ?? null,
      status: "ACTIVE",
      startsAt,
      endsAt,
      cutoffAt: endsAt,
    },
    select: {
      id: true,
      status: true,
      startsAt: true,
      endsAt: true,
      cutoffAt: true,
      ratePlanId: true,
      createdAt: true,
    },
  });

  return NextResponse.json({
    ok: true,
    action: "created",
    period,
    vehicle,
    subscription: created,
  });
}

