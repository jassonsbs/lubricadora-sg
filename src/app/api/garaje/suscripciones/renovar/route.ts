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

function normalizePaymentMethod(input: unknown): "CASH" | "TRANSFER" | null {
  if (typeof input !== "string") return null;
  const v = input.trim().toUpperCase();
  if (v === "CASH" || v === "TRANSFER") return v;
  return null;
}

function normalizeReference(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const t = input.trim();
  return t ? t.slice(0, 120) : null;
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

function usd(v: number | { toNumber(): number } | null | undefined): number {
  if (v == null) return 0;
  if (typeof v === "number") return v;
  return v.toNumber();
}

/** Precio del pase según regla activa (misma lógica que seed de tarifas). */
async function getPassPriceUsd(params: {
  ratePlanId: number;
  period: Period;
  vehicleSize: "SMALL" | "MEDIUM" | "LARGE";
}): Promise<number> {
  const kind = params.period === "WEEK" ? "WEEK_PASS" : "MONTH_PASS";
  const sized = await garagePrisma.rateRule.findFirst({
    where: {
      ratePlanId: params.ratePlanId,
      kind,
      isActive: true,
      vehicleSize: params.vehicleSize,
    },
    orderBy: [{ priority: "desc" }, { id: "desc" }],
    select: { priceUsd: true },
  });
  if (sized && usd(sized.priceUsd) > 0) return usd(sized.priceUsd);
  const fallback = await garagePrisma.rateRule.findFirst({
    where: {
      ratePlanId: params.ratePlanId,
      kind,
      isActive: true,
      vehicleSize: null,
    },
    orderBy: [{ priority: "desc" }, { id: "desc" }],
    select: { priceUsd: true },
  });
  return fallback ? usd(fallback.priceUsd) : 0;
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
  const paymentMethodRaw = normalizePaymentMethod((body as { paymentMethod?: unknown } | null)?.paymentMethod);
  const reference = normalizeReference((body as { reference?: unknown } | null)?.reference);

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

  const priceUsd = await getPassPriceUsd({
    ratePlanId,
    period,
    vehicleSize: vehicle.size,
  });

  let paymentMethod: "CASH" | "TRANSFER" = "CASH";
  let paymentReference: string | null = null;
  if (priceUsd > 0) {
    if (!paymentMethodRaw) {
      return NextResponse.json(
        { ok: false, error: "paymentMethod requerido: CASH (efectivo) o TRANSFER (transferencia)." },
        { status: 400 },
      );
    }
    paymentMethod = paymentMethodRaw;
    if (paymentMethod === "TRANSFER") {
      if (!reference) {
        return NextResponse.json(
          { ok: false, error: "Ingresa el número de comprobante para transferencia." },
          { status: 400 },
        );
      }
      paymentReference = reference;
    }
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
    select: {
      id: true,
      startsAt: true,
      endsAt: true,
      cutoffAt: true,
      status: true,
      ratePlanId: true,
    },
  });

  const days = period === "WEEK" ? 7 : 30;

  const periodLabel = period === "WEEK" ? "WEEK" : "MONTH";

  if (active) {
    const base = active.endsAt > now ? active.endsAt : now;
    const newEnd = addDays(base, days);
    const updated = await garagePrisma.$transaction(async (tx) => {
      const sub = await tx.garageSubscription.update({
        where: { id: active.id },
        data: { endsAt: newEnd, cutoffAt: newEnd, status: "ACTIVE" },
        select: {
          id: true,
          status: true,
          startsAt: true,
          endsAt: true,
          cutoffAt: true,
          ratePlanId: true,
          updatedAt: true,
        },
      });
      await tx.garageSubscriptionPayment.create({
        data: {
          vehicleId: vehicle.id,
          subscriptionId: sub.id,
          period: periodLabel,
          amountUsd: priceUsd,
          method: paymentMethod,
          reference: paymentReference,
        },
      });
      return sub;
    });

    return NextResponse.json({
      ok: true,
      action: "extended",
      period,
      vehicle,
      subscription: updated,
    });
  }

  const startsAt = now;
  const endsAt = addDays(startsAt, days);
  const created = await garagePrisma.$transaction(async (tx) => {
    const sub = await tx.garageSubscription.create({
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
    await tx.garageSubscriptionPayment.create({
      data: {
        vehicleId: vehicle.id,
        subscriptionId: sub.id,
        period: periodLabel,
        amountUsd: priceUsd,
        method: paymentMethod,
        reference: paymentReference,
      },
    });
    return sub;
  });

  return NextResponse.json({
    ok: true,
    action: "created",
    period,
    vehicle,
    subscription: created,
  });
}

