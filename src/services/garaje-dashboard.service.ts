import { garagePrisma } from "@/lib/prisma-garaje";

type MoneyLike = number | { toNumber(): number } | null | undefined;

function toMoney(v: MoneyLike): number {
  if (v == null) return 0;
  if (typeof v === "number") return v;
  return v.toNumber();
}

function dayRangeEcuador(now = new Date()): { start: Date; end: Date } {
  const local = new Date(now.getTime() - 5 * 60 * 60 * 1000);
  const y = local.getUTCFullYear();
  const m = String(local.getUTCMonth() + 1).padStart(2, "0");
  const d = String(local.getUTCDate()).padStart(2, "0");
  const ymd = `${y}-${m}-${d}`;
  return {
    start: new Date(`${ymd}T00:00:00-05:00`),
    end: new Date(`${ymd}T23:59:59.999-05:00`),
  };
}

export type GarajeDashboardData = {
  occupancy: {
    occupied: number;
  };
  dayFlow: {
    entries: number;
    exits: number;
  };
  revenueToday: {
    amountUsd: number;
    paymentsCount: number;
  };
  alerts: {
    expiringSubscriptions: number;
    expiringList: Array<{
      id: number;
      plate: string;
      customerName: string;
      endsAt: string;
    }>;
  };
  asOf: string;
};

export async function getGarajeDashboardData(): Promise<GarajeDashboardData> {
  const now = new Date();
  const { start, end } = dayRangeEcuador(now);
  const alertThreshold = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

  const [occupied, entries, exits, payments, expiringSubscriptions, expiringList] = await Promise.all([
    garagePrisma.parkingStay.count({ where: { status: "OPEN" } }),
    garagePrisma.parkingStay.count({ where: { enteredAt: { gte: start, lte: end } } }),
    garagePrisma.parkingStay.count({ where: { exitedAt: { gte: start, lte: end } } }),
    garagePrisma.parkingPayment.findMany({
      where: { createdAt: { gte: start, lte: end } },
      select: { amountUsd: true },
    }),
    garagePrisma.garageSubscription.count({
      where: {
        status: "ACTIVE",
        endsAt: { gt: now, lte: alertThreshold },
      },
    }),
    garagePrisma.garageSubscription.findMany({
      where: {
        status: "ACTIVE",
        endsAt: { gt: now, lte: alertThreshold },
      },
      orderBy: { endsAt: "asc" },
      take: 8,
      select: {
        id: true,
        endsAt: true,
        vehicle: { select: { plate: true } },
        customer: { select: { fullName: true } },
      },
    }),
  ]);

  const amountUsd = payments.reduce((acc, p) => acc + toMoney(p.amountUsd), 0);

  return {
    occupancy: {
      occupied,
    },
    dayFlow: {
      entries,
      exits,
    },
    revenueToday: {
      amountUsd,
      paymentsCount: payments.length,
    },
    alerts: {
      expiringSubscriptions,
      expiringList: expiringList.map((s) => ({
        id: s.id,
        plate: s.vehicle.plate,
        customerName: s.customer?.fullName ?? "Cliente sin nombre",
        endsAt: s.endsAt.toISOString(),
      })),
    },
    asOf: now.toISOString(),
  };
}
