import { NextResponse } from "next/server";

import { garagePrisma } from "@/lib/prisma-garaje";

function normalizeToken(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const t = input.trim();
  return t ? t : null;
}

function normalizePlate(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const plate = input.trim().toUpperCase().replace(/\s+/g, "");
  if (!plate) return null;
  return plate.replace(/-/g, "");
}

function normalizePaymentMethod(input: unknown): "CASH" | "TRANSFER" | "CARD" | null {
  if (typeof input !== "string") return null;
  const v = input.trim().toUpperCase();
  if (v === "CASH" || v === "TRANSFER" || v === "CARD") return v;
  return null;
}

function normalizeAgreementCode(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const value = input.trim().toUpperCase();
  return value.length > 0 ? value : null;
}

function usd(v: number | { toNumber(): number } | null | undefined): number {
  if (v == null) return 0;
  if (typeof v === "number") return v;
  return v.toNumber();
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

const MINUTES_PER_DAY = 60 * 24;

function formatDurationLabel(totalMinutes: number): string {
  const minutes = Math.max(0, Math.floor(totalMinutes));

  if (minutes >= MINUTES_PER_DAY) {
    const days = Math.floor(minutes / MINUTES_PER_DAY);
    const rem = minutes % MINUTES_PER_DAY;
    const h = Math.floor(rem / 60);
    const m = rem % 60;
    const dayWord = days === 1 ? "día" : "días";
    if (rem === 0) return `${days} ${dayWord}`;
    if (h === 0) return `${days} ${dayWord} ${m} min`;
    if (m === 0) return `${days} ${dayWord} ${h} h`;
    return `${days} ${dayWord} ${h} h ${m} min`;
  }

  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}

function roundingRuleLabel(totalMinutes: number): string {
  if (totalMinutes < 24 * 60) {
    return "Regla de redondeo actual: por día (1 día mínimo).";
  }
  return "Regla de redondeo actual: bloques diarios acumulados.";
}

/** Igual que en check-in: vence suscripciones ACTIVE cuya fecha de fin ya pasó. */
async function expireStaleGarageSubscriptions(vehicleId: number, now: Date): Promise<void> {
  await garagePrisma.garageSubscription.updateMany({
    where: { vehicleId, status: "ACTIVE", endsAt: { lte: now } },
    data: { status: "EXPIRED" },
  });
}

/** Suscripción mensual vigente a la fecha indicada (entrada/salida). */
async function findActiveSubscriptionIdAt(vehicleId: number, at: Date): Promise<number | null> {
  const row = await garagePrisma.garageSubscription.findFirst({
    where: {
      vehicleId,
      status: "ACTIVE",
      startsAt: { lte: at },
      endsAt: { gt: at },
    },
    orderBy: { endsAt: "desc" },
    select: { id: true },
  });
  return row?.id ?? null;
}

async function computeChargeUsd(params: {
  stayId: string;
  ratePlanId: number | null;
  enteredAt: Date;
  exitedAt: Date;
  appliedSubscriptionId: number | null;
  vehicleSize: "SMALL" | "MEDIUM" | "LARGE";
}): Promise<{
  chargedUsd: number;
  appliedRuleKind: "DAY_FLAT" | null;
  pricingNotes: string;
}> {
  const minutes = Math.max(
    0,
    Math.ceil((params.exitedAt.getTime() - params.enteredAt.getTime()) / 60000),
  );
  const days = Math.max(1, Math.ceil(minutes / (60 * 24)));

  if (params.appliedSubscriptionId != null) {
    return {
      chargedUsd: 0,
      appliedRuleKind: null,
      pricingNotes: `Suscripción aplicada (stay=${params.stayId}). Duración: ${minutes} min.`,
    };
  }

  if (params.ratePlanId == null) {
    return {
      chargedUsd: 0,
      appliedRuleKind: null,
      pricingNotes: `Sin ratePlan. Duración: ${minutes} min. (motor de tarifas v1 pendiente).`,
    };
  }

  const rules = await garagePrisma.rateRule.findMany({
    where: {
      ratePlanId: params.ratePlanId,
      isActive: true,
      kind: { in: ["DAY_FLAT"] },
    },
    orderBy: [{ priority: "desc" }, { id: "desc" }],
    select: { kind: true, priceUsd: true, vehicleSize: true },
  });

  const pick = (kind: "DAY_FLAT") => {
    const sized = rules.find(
      (r) =>
        r.kind === kind &&
        r.vehicleSize === params.vehicleSize &&
        usd(r.priceUsd) > 0,
    );
    if (sized) return sized;
    return (
      rules.find((r) => r.kind === kind && r.vehicleSize == null && usd(r.priceUsd) > 0) ?? null
    );
  };

  const dayRule = pick("DAY_FLAT");
  if (!dayRule || usd(dayRule.priceUsd) <= 0) {
    return {
      chargedUsd: 0,
      appliedRuleKind: null,
      pricingNotes: `RatePlan=${params.ratePlanId} sin regla DAY_FLAT activa. Duración: ${minutes} min.`,
    };
  }

  const dayPrice = usd(dayRule.priceUsd);
  const totalUsd = days * dayPrice;
  const pricingNotes = `Tarifa diaria. Duración: ${minutes} min (~${days} día(s)). Cálculo: ${days} × $${dayPrice.toFixed(
    2,
  )} = $${totalUsd.toFixed(2)}.`;

  return { chargedUsd: totalUsd, appliedRuleKind: "DAY_FLAT", pricingNotes };
}

async function applyAgreementDiscount(params: {
  agreementCode: string | null;
  baseChargedUsd: number;
  now: Date;
  isMonthlyStay: boolean;
}): Promise<{
  appliedAgreementId: number | null;
  discountUsd: number;
  finalChargedUsd: number;
  agreementCode: string | null;
  notesSuffix: string;
}> {
  if (!params.agreementCode || params.baseChargedUsd <= 0) {
    return {
      appliedAgreementId: null,
      discountUsd: 0,
      finalChargedUsd: params.baseChargedUsd,
      agreementCode: null,
      notesSuffix: "",
    };
  }

  const code = params.agreementCode.toUpperCase();
  const fixedMap: Record<
    string,
    {
      benefitType: "FIXED_DISCOUNT" | "PERCENT_DISCOUNT";
      value: number;
      maxDiscountUsd: number | null;
      appliesTo: "MONTHLY_ONLY" | "DAILY_ONLY";
    }
  > = {
    LSG_MENSUAL_10: {
      benefitType: "PERCENT_DISCOUNT",
      value: 10,
      maxDiscountUsd: null,
      appliesTo: "MONTHLY_ONLY",
    },
    LSG_DIARIO_1: {
      benefitType: "PERCENT_DISCOUNT",
      value: 50,
      maxDiscountUsd: null,
      appliesTo: "DAILY_ONLY",
    },
    LSG_DIARIO_2: {
      benefitType: "PERCENT_DISCOUNT",
      value: 100,
      maxDiscountUsd: null,
      appliesTo: "DAILY_ONLY",
    },
  };

  const rule = fixedMap[code];
  if (!rule) throw new Error("agreementCode inválido o inactivo");

  if (rule.appliesTo === "MONTHLY_ONLY" && !params.isMonthlyStay) {
    throw new Error("Convenio válido solo para mensualidad");
  }
  if (rule.appliesTo === "DAILY_ONLY" && params.isMonthlyStay) {
    throw new Error("Convenio válido solo para diario");
  }

  const value = rule.value;
  const maxDiscount = rule.maxDiscountUsd ?? 0;

  let discountUsd = 0;
  if (rule.benefitType === "FIXED_DISCOUNT") {
    discountUsd = value;
  } else {
    discountUsd = params.baseChargedUsd * (value / 100);
    if (maxDiscount > 0) {
      discountUsd = Math.min(discountUsd, maxDiscount);
    }
  }

  discountUsd = round2(Math.max(0, Math.min(params.baseChargedUsd, discountUsd)));
  const finalChargedUsd = round2(Math.max(0, params.baseChargedUsd - discountUsd));

  return {
    appliedAgreementId: null,
    discountUsd,
    finalChargedUsd,
    agreementCode: code,
    notesSuffix: ` Convenio ${code} aplicado (${rule.benefitType}). Descuento: $${discountUsd.toFixed(2)}.`,
  };
}

type StayLookup = {
  id: string;
  enteredAt: Date;
  ratePlanId: number | null;
  appliedSubscriptionId: number | null;
  siteId: number;
  ticketId: string | null;
  ticketQrToken: string | null;
  vehicle: { id: number; plate: string; size: "SMALL" | "MEDIUM" | "LARGE" };
};

async function findOpenStayByLookup(params: {
  mode: "AUTO" | "QR" | "PLATE";
  query: string;
}): Promise<StayLookup | null> {
  if (params.mode === "QR" || params.mode === "AUTO") {
    const byQr = await garagePrisma.parkingStay.findFirst({
      where: { ticketQrToken: params.query, status: "OPEN" },
      select: {
        id: true,
        enteredAt: true,
        ratePlanId: true,
        appliedSubscriptionId: true,
        siteId: true,
        ticketId: true,
        ticketQrToken: true,
        vehicle: { select: { id: true, plate: true, size: true } },
      },
    });
    if (byQr) return byQr;
    if (params.mode === "QR") return null;
  }

  const plate = normalizePlate(params.query);
  if (!plate) return null;
  return garagePrisma.parkingStay.findFirst({
    where: {
      status: "OPEN",
      vehicle: { plate },
    },
    orderBy: { enteredAt: "desc" },
    select: {
      id: true,
      enteredAt: true,
      ratePlanId: true,
      appliedSubscriptionId: true,
      siteId: true,
      ticketId: true,
      ticketQrToken: true,
      vehicle: { select: { id: true, plate: true, size: true } },
    },
  });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim();
  if (!q) {
    return NextResponse.json({ ok: false, error: "q requerido (placa o token QR)" }, { status: 400 });
  }

  const modeRaw = (url.searchParams.get("mode") ?? "AUTO").trim().toUpperCase();
  const mode: "AUTO" | "QR" | "PLATE" =
    modeRaw === "QR" || modeRaw === "PLATE" || modeRaw === "AUTO" ? modeRaw : "AUTO";
  const agreementCode = normalizeAgreementCode(url.searchParams.get("agreementCode"));

  const stay = await findOpenStayByLookup({ mode, query: q });
  if (!stay) {
    return NextResponse.json(
      { ok: false, error: "No existe una estadía OPEN para esa placa/QR" },
      { status: 404 },
    );
  }

  const now = new Date();
  await expireStaleGarageSubscriptions(stay.vehicle.id, now);
  const subscriptionIdAtExit = await findActiveSubscriptionIdAt(stay.vehicle.id, now);

  const durationMinutes = Math.max(0, Math.ceil((now.getTime() - stay.enteredAt.getTime()) / 60000));
  const pricing = await computeChargeUsd({
    stayId: stay.id,
    ratePlanId: stay.ratePlanId ?? null,
    enteredAt: stay.enteredAt,
    exitedAt: now,
    appliedSubscriptionId: subscriptionIdAtExit,
    vehicleSize: stay.vehicle.size,
  });

  let agreementDiscount;
  try {
    agreementDiscount = await applyAgreementDiscount({
      agreementCode,
      baseChargedUsd: pricing.chargedUsd,
      now,
      isMonthlyStay: subscriptionIdAtExit != null,
    });
  } catch {
    return NextResponse.json({ ok: false, error: "agreementCode inválido o inactivo" }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    stay: {
      id: stay.id,
      ticketId: stay.ticketId,
      ticketQrToken: stay.ticketQrToken,
      enteredAt: stay.enteredAt,
      vehicle: stay.vehicle,
    },
    timing: {
      now: now.toISOString(),
      durationMinutes,
      durationLabel: formatDurationLabel(durationMinutes),
    },
    pricing: {
      baseUsd: round2(pricing.chargedUsd),
      discountUsd: round2(agreementDiscount.discountUsd),
      totalUsd: round2(agreementDiscount.finalChargedUsd),
      appliedRuleKind: pricing.appliedRuleKind,
      notes: pricing.pricingNotes,
      roundingRule: roundingRuleLabel(durationMinutes),
    },
    agreement: agreementDiscount.appliedAgreementId
      ? {
          appliedAgreementId: agreementDiscount.appliedAgreementId,
          agreementCode: agreementDiscount.agreementCode,
        }
      : null,
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "JSON inválido" }, { status: 400 });
  }

  const ticketQrToken = normalizeToken((body as { ticketQrToken?: unknown } | null)?.ticketQrToken);
  const plateLookup = normalizePlate((body as { plate?: unknown } | null)?.plate);
  if (!ticketQrToken && !plateLookup) {
    return NextResponse.json(
      { ok: false, error: "ticketQrToken o plate requerido" },
      { status: 400 },
    );
  }

  const paymentMethod = normalizePaymentMethod(
    (body as { paymentMethod?: unknown } | null)?.paymentMethod,
  );
  const reference =
    typeof (body as { reference?: unknown } | null)?.reference === "string"
      ? ((body as { reference?: unknown } | null)?.reference as string).trim() || null
      : null;
  const operatorUserId =
    typeof (body as { operatorUserId?: unknown } | null)?.operatorUserId === "string"
      ? ((body as { operatorUserId?: unknown } | null)?.operatorUserId as string).trim() || null
      : null;

  const agreementCode = normalizeAgreementCode(
    (body as { agreementCode?: unknown } | null)?.agreementCode,
  );

  const now = new Date();

  const stay = await garagePrisma.parkingStay.findFirst({
    where: ticketQrToken
      ? { ticketQrToken, status: "OPEN" }
      : { status: "OPEN", vehicle: { plate: plateLookup! } },
    select: {
      id: true,
      status: true,
      enteredAt: true,
      exitedAt: true,
      ratePlanId: true,
      appliedSubscriptionId: true,
      siteId: true,
      vehicle: { select: { plate: true, id: true, size: true } },
    },
  });

  if (!stay) {
    return NextResponse.json(
      { ok: false, error: "No existe una estadía OPEN para ese criterio" },
      { status: 404 },
    );
  }

  await expireStaleGarageSubscriptions(stay.vehicle.id, now);
  const subscriptionIdAtExit = await findActiveSubscriptionIdAt(stay.vehicle.id, now);

  const pricing = await computeChargeUsd({
    stayId: stay.id,
    ratePlanId: stay.ratePlanId ?? null,
    enteredAt: stay.enteredAt,
    exitedAt: now,
    appliedSubscriptionId: subscriptionIdAtExit,
    vehicleSize: stay.vehicle.size,
  });

  let agreementDiscount;
  try {
    agreementDiscount = await applyAgreementDiscount({
      agreementCode,
      baseChargedUsd: pricing.chargedUsd,
      now,
      isMonthlyStay: subscriptionIdAtExit != null,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "agreementCode inválido o sin regla activa" },
      { status: 400 },
    );
  }

  const appliedAgreementId = agreementDiscount.appliedAgreementId;
  const agreementDiscountUsd = agreementDiscount.discountUsd;
  const finalChargedUsd = agreementDiscount.finalChargedUsd;
  const pricingNotes = `${pricing.pricingNotes}${agreementDiscount.notesSuffix}`;

  if (finalChargedUsd > 0 && !paymentMethod) {
    return NextResponse.json(
      { ok: false, error: "paymentMethod requerido para cobros > 0" },
      { status: 400 },
    );
  }

  const result = await garagePrisma.$transaction(async (tx) => {
    const closed = await tx.parkingStay.update({
      where: { id: stay.id },
      data: {
        status: "CLOSED",
        exitedAt: now,
        chargedUsd: finalChargedUsd,
        appliedRuleKind: pricing.appliedRuleKind,
        pricingNotes,
        appliedAgreementId,
        agreementDiscountUsd,
        appliedSubscriptionId: subscriptionIdAtExit,
      },
      select: {
        id: true,
        status: true,
        enteredAt: true,
        exitedAt: true,
        chargedUsd: true,
        chargedCurrency: true,
        appliedRuleKind: true,
        pricingNotes: true,
      },
    });

    const payment =
      finalChargedUsd > 0 && paymentMethod
        ? await tx.parkingPayment.create({
            data: {
              stayId: stay.id,
              method: paymentMethod,
              amountUsd: finalChargedUsd,
              currency: closed.chargedCurrency,
              reference,
              operatorUserId,
            },
            select: {
              id: true,
              method: true,
              amountUsd: true,
              currency: true,
              reference: true,
              operatorUserId: true,
              createdAt: true,
            },
          })
        : null;

    return { closed, payment };
  });

  return NextResponse.json({
    ok: true,
    stay: result.closed,
    payment: result.payment,
    agreement: appliedAgreementId
      ? { appliedAgreementId, agreementCode, discountUsd: agreementDiscountUsd }
      : null,
    vehicle: stay.vehicle,
  });
}
