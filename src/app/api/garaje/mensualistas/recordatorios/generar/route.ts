import { NextResponse } from "next/server";

import { garagePrisma } from "@/lib/prisma-garaje";

function toDateRange(daysAhead: number): { from: Date; to: Date } {
  const from = new Date();
  const to = new Date(from.getTime() + daysAhead * 24 * 60 * 60 * 1000);
  return { from, to };
}

function daysBetweenCeil(a: Date, b: Date): number {
  return Math.max(0, Math.ceil((b.getTime() - a.getTime()) / (24 * 60 * 60 * 1000)));
}

export async function POST(request: Request) {
  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const daysAheadRaw = Number((body as { daysAhead?: unknown } | null)?.daysAhead ?? 3);
  const plateRaw = (body as { plate?: unknown } | null)?.plate;
  const plate =
    typeof plateRaw === "string" ? plateRaw.trim().toUpperCase().replace(/\s+/g, "").replace(/-/g, "") : "";
  const daysAhead = Number.isFinite(daysAheadRaw)
    ? Math.max(0, Math.min(30, Math.floor(daysAheadRaw)))
    : 3;

  const { from, to } = toDateRange(daysAhead);

  // Mantener estados consistentes antes de generar recordatorios.
  await garagePrisma.garageSubscription.updateMany({
    where: { status: "ACTIVE", endsAt: { lte: from } },
    data: { status: "EXPIRED" },
  });

  const candidates = await garagePrisma.garageSubscription.findMany({
    where: {
      status: "ACTIVE",
      endsAt: { gt: from, lte: to },
      vehicle: { customerId: { not: null } },
      ...(plate ? { vehicle: { plate, customerId: { not: null } } } : {}),
    },
    orderBy: { endsAt: "asc" },
    select: {
      id: true,
      startsAt: true,
      endsAt: true,
      vehicle: {
        select: {
          plate: true,
          customer: {
            select: {
              id: true,
              fullName: true,
              phone: true,
              email: true,
            },
          },
        },
      },
    },
  });

  let createdWhatsapp = 0;
  let createdEmail = 0;
  let skipped = 0;

  for (const sub of candidates) {
    const customer = sub.vehicle.customer;
    if (!customer) {
      skipped += 1;
      continue;
    }

    const remainingDays = daysBetweenCeil(new Date(), sub.endsAt);
    const baseTemplate = `monthly_expiry_reminder_d${remainingDays}_sub${sub.id}`;
    const payload = {
      subscriptionId: sub.id,
      plate: sub.vehicle.plate,
      customerName: customer.fullName,
      endsAt: sub.endsAt.toISOString(),
      daysRemaining: remainingDays,
    };

    if (customer.phone) {
      const existsWhatsapp = await garagePrisma.notificationOutbox.findFirst({
        where: {
          channel: "WHATSAPP",
          to: customer.phone,
          template: baseTemplate,
          status: { in: ["PENDING", "SENDING", "SENT"] },
        },
        select: { id: true },
      });
      if (!existsWhatsapp) {
        await garagePrisma.notificationOutbox.create({
          data: {
            channel: "WHATSAPP",
            to: customer.phone,
            template: baseTemplate,
            payload,
            status: "PENDING",
          },
        });
        createdWhatsapp += 1;
      }
    }

    if (customer.email) {
      const existsEmail = await garagePrisma.notificationOutbox.findFirst({
        where: {
          channel: "EMAIL",
          to: customer.email,
          template: baseTemplate,
          status: { in: ["PENDING", "SENDING", "SENT"] },
        },
        select: { id: true },
      });
      if (!existsEmail) {
        await garagePrisma.notificationOutbox.create({
          data: {
            channel: "EMAIL",
            to: customer.email,
            template: baseTemplate,
            payload,
            status: "PENDING",
          },
        });
        createdEmail += 1;
      }
    }
  }

  return NextResponse.json({
    ok: true,
    window: {
      from: from.toISOString(),
      to: to.toISOString(),
      daysAhead,
    },
    candidates: candidates.length,
    created: {
      whatsapp: createdWhatsapp,
      email: createdEmail,
      total: createdWhatsapp + createdEmail,
    },
    skipped,
  });
}

