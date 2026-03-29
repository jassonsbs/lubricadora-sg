import { NextResponse } from "next/server";

import { garagePrisma } from "@/lib/prisma-garaje";

function parseDateYmd(input: string): { y: number; m: number; d: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input);
  if (!m) return null;
  const y = Number(m[1]);
  const mm = Number(m[2]);
  const d = Number(m[3]);
  if (!Number.isInteger(y) || !Number.isInteger(mm) || !Number.isInteger(d)) return null;
  if (mm < 1 || mm > 12) return null;
  if (d < 1 || d > 31) return null;
  return { y, m: mm, d };
}

function rangeForEcuador(fromYmd: string, toYmd: string): { start: Date; end: Date } | null {
  if (!parseDateYmd(fromYmd) || !parseDateYmd(toYmd)) return null;
  const start = new Date(`${fromYmd}T00:00:00-05:00`);
  const end = new Date(`${toYmd}T23:59:59.999-05:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  if (start.getTime() > end.getTime()) return null;
  return { start, end };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const from = (url.searchParams.get("from") ?? "").trim();
  const to = (url.searchParams.get("to") ?? "").trim();

  if (!from || !to) {
    return NextResponse.json(
      { ok: false, error: "from y to requeridos (YYYY-MM-DD)" },
      { status: 400 },
    );
  }

  const range = rangeForEcuador(from, to);
  if (!range) {
    return NextResponse.json(
      { ok: false, error: "Rango inválido. Usa from/to YYYY-MM-DD y from <= to" },
      { status: 400 },
    );
  }

  const toNum = (v: number | { toNumber(): number } | null | undefined) =>
    typeof v === "number" ? v : v?.toNumber() ?? 0;

  const payments = await garagePrisma.parkingPayment.findMany({
    where: { createdAt: { gte: range.start, lte: range.end } },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      createdAt: true,
      method: true,
      amountUsd: true,
      currency: true,
      reference: true,
      stay: {
        select: {
          id: true,
          ticketId: true,
          enteredAt: true,
          exitedAt: true,
          vehicle: { select: { plate: true } },
        },
      },
    },
  });

  const totalsByMethod = payments.reduce(
    (acc, p) => {
      acc[p.method] = (acc[p.method] ?? 0) + toNum(p.amountUsd);
      return acc;
    },
    {} as Record<string, number>,
  );

  const total = payments.reduce((acc, p) => acc + toNum(p.amountUsd), 0);

  const daysSpan = Math.max(1, Math.ceil((range.end.getTime() - range.start.getTime() + 1) / (24 * 60 * 60 * 1000)));
  const previousEnd = new Date(range.start.getTime() - 1);
  const previousStart = new Date(previousEnd.getTime() - daysSpan * 24 * 60 * 60 * 1000 + 1);
  const previousAgg = await garagePrisma.parkingPayment.aggregate({
    where: { createdAt: { gte: previousStart, lte: previousEnd } },
    _sum: { amountUsd: true },
  });
  const previousTotal = toNum(previousAgg._sum.amountUsd);
  const growthPctVsPrevious = previousTotal > 0 ? ((total - previousTotal) / previousTotal) * 100 : null;

  const closedStays = await garagePrisma.parkingStay.findMany({
    where: {
      status: "CLOSED",
      exitedAt: { gte: range.start, lte: range.end },
    },
    select: { chargedUsd: true, appliedSubscriptionId: true, agreementDiscountUsd: true },
  });

  const mix = closedStays.reduce(
    (acc, s) => {
      const charged = toNum(s.chargedUsd);
      const discount = toNum(s.agreementDiscountUsd);
      acc.discountUsd += discount;
      if (s.appliedSubscriptionId) acc.mensualistasUsd += charged;
      else acc.visitantesUsd += charged;
      return acc;
    },
    { mensualistasUsd: 0, visitantesUsd: 0, discountUsd: 0 },
  );

  const voidedCount = await garagePrisma.parkingStay.count({
    where: { status: "VOIDED", createdAt: { gte: range.start, lte: range.end } },
  });

  return NextResponse.json({
    ok: true,
    from,
    to,
    timezone: "America/Guayaquil",
    range: { start: range.start.toISOString(), end: range.end.toISOString() },
    totals: {
      currency: payments[0]?.currency ?? "USD",
      amountUsd: total,
      count: payments.length,
      averageTicketUsd: payments.length > 0 ? total / payments.length : 0,
      growthPctVsPrevious,
      byMethod: Object.entries(totalsByMethod)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([method, amountUsd]) => ({ method, amountUsd })),
    },
    mix: {
      mensualistasUsd: mix.mensualistasUsd,
      visitantesUsd: mix.visitantesUsd,
    },
    discounts: {
      totalUsd: mix.discountUsd,
      ticketsWithDiscount: closedStays.filter((s) => toNum(s.agreementDiscountUsd) > 0).length,
    },
    voided: {
      count: voidedCount,
    },
    payments: payments.map((p) => ({
      id: p.id,
      createdAt: p.createdAt,
      method: p.method,
      amountUsd: toNum(p.amountUsd),
      currency: p.currency,
      reference: p.reference,
      stay: {
        id: p.stay.id,
        ticketId: p.stay.ticketId,
        enteredAt: p.stay.enteredAt,
        exitedAt: p.stay.exitedAt,
        plate: p.stay.vehicle.plate,
      },
    })),
  });
}

