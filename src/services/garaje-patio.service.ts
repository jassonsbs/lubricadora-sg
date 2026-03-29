import { garagePrisma } from "@/lib/prisma-garaje";

export type GarajePatioItem = {
  stayId: string;
  plate: string;
  vehicleSize: "SMALL" | "MEDIUM" | "LARGE";
  enteredAt: string;
  subscription: {
    active: boolean;
    endsAt: string | null;
  };
};

export async function listVehiculosEnPatio(): Promise<GarajePatioItem[]> {
  const now = new Date();
  const rows = await garagePrisma.parkingStay.findMany({
    where: { status: "OPEN" },
    orderBy: { enteredAt: "asc" },
    select: {
      id: true,
      enteredAt: true,
      vehicle: {
        select: {
          plate: true,
          size: true,
          subscriptions: {
            where: { status: "ACTIVE", startsAt: { lte: now }, endsAt: { gt: now } },
            orderBy: { endsAt: "desc" },
            take: 1,
            select: { endsAt: true },
          },
        },
      },
    },
  });

  return rows.map((r) => ({
    stayId: r.id,
    plate: r.vehicle.plate,
    vehicleSize: r.vehicle.size,
    enteredAt: r.enteredAt.toISOString(),
    subscription: {
      active: r.vehicle.subscriptions.length > 0,
      endsAt: r.vehicle.subscriptions[0]?.endsAt?.toISOString() ?? null,
    },
  }));
}
