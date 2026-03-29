import { NextResponse } from "next/server";

import { garagePrisma } from "@/lib/prisma-garaje";

function parseMonthYm(input: string): { y: number; m: number } | null {
  const m = /^(\d{4})-(\d{2})$/.exec(input);
  if (!m) return null;
  const y = Number(m[1]);
  const mm = Number(m[2]);
  if (!Number.isInteger(y) || !Number.isInteger(mm)) return null;
  if (mm < 1 || mm > 12) return null;
  return { y, m: mm };
}

function monthRangeForEcuador(monthYm: string): { start: Date; end: Date } | null {
  const p = parseMonthYm(monthYm);
  if (!p) return null;
  const start = new Date(`${monthYm}-01T00:00:00-05:00`);
  const nextMonth = p.m === 12 ? `${p.y + 1}-01` : `${p.y}-${String(p.m + 1).padStart(2, "0")}`;
  const end = new Date(`${nextMonth}-01T00:00:00-05:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  return { start, end };
}

function ymdInEcuador(d: Date): string {
  // Convertimos a “fecha Ecuador” usando offset fijo -05:00.
  const ms = d.getTime() - 5 * 60 * 60 * 1000;
  const dt = new Date(ms);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const day = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const month = (url.searchParams.get("month") ?? "").trim(); // YYYY-MM
  if (!month) {
    return NextResponse.json(
      { ok: false, error: "month requerido (YYYY-MM)" },
      { status: 400 },
    );
  }

  const range = monthRangeForEcuador(month);
  if (!range) {
    return NextResponse.json(
      { ok: false, error: "month inválido, usa YYYY-MM" },
      { status: 400 },
    );
  }

  const toNum = (v: number | { toNumber(): number } | null | undefined) =>
    typeof v === "number" ? v : v?.toNumber() ?? 0;

  // Usamos < end para cortar al inicio del mes siguiente (más exacto que 23:59:59.999).
  const payments = await garagePrisma.parkingPayment.findMany({
    where: { createdAt: { gte: range.start, lt: range.end } },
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
          vehicle: { select: { plate: true } },
        },
      },
    },
  });

  const byDay: Record<
    string,
    { amountUsd: number; count: number; byMethod: Record<string, number> }
  > = {};

  for (const p of payments) {
    const day = ymdInEcuador(p.createdAt);
    const amt = toNum(p.amountUsd);
    const slot = (byDay[day] ??= { amountUsd: 0, count: 0, byMethod: {} });
    slot.amountUsd += amt;
    slot.count += 1;
    slot.byMethod[p.method] = (slot.byMethod[p.method] ?? 0) + amt;
  }

  const total = payments.reduce((acc, p) => acc + toNum(p.amountUsd), 0);
  const totalsByMethod = payments.reduce(
    (acc, p) => {
      acc[p.method] = (acc[p.method] ?? 0) + toNum(p.amountUsd);
      return acc;
    },
    {} as Record<string, number>,
  );
  const monthParts = parseMonthYm(month)!;
  const prevMonth =
    monthParts.m === 1
      ? `${monthParts.y - 1}-12`
      : `${monthParts.y}-${String(monthParts.m - 1).padStart(2, "0")}`;
  const prevRange = monthRangeForEcuador(prevMonth);
  const previousAgg = prevRange
    ? await garagePrisma.parkingPayment.aggregate({
        where: { createdAt: { gte: prevRange.start, lt: prevRange.end } },
        _sum: { amountUsd: true },
      })
    : null;
  const previousTotal = toNum(previousAgg?._sum.amountUsd);
  const growthPctVsPrevious = previousTotal > 0 ? ((total - previousTotal) / previousTotal) * 100 : null;

  const closedStays = await garagePrisma.parkingStay.findMany({
    where: {
      status: "CLOSED",
      exitedAt: { gte: range.start, lt: range.end },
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
    where: { status: "VOIDED", createdAt: { gte: range.start, lt: range.end } },
  });

  return NextResponse.json({
    ok: true,
    month,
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
    days: Object.entries(byDay)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, v]) => ({
        date,
        amountUsd: v.amountUsd,
        count: v.count,
        byMethod: Object.entries(v.byMethod)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([method, amountUsd]) => ({ method, amountUsd })),
      })),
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
        plate: p.stay.vehicle.plate,
      },
    })),
  });
}

