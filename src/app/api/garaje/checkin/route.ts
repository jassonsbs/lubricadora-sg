import { randomBytes } from "node:crypto";

import { NextResponse } from "next/server";

import { garagePrisma } from "@/lib/prisma-garaje";

function normalizePlate(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const plate = input.trim().toUpperCase().replace(/\s+/g, "");
  if (!plate) return null;
  // Permitimos guiones pero los removemos para uniformidad (ABC-123 => ABC123)
  return plate.replace(/-/g, "");
}

function newTicketId(): string {
  // Código corto para ticket visible (no secreto)
  return randomBytes(5).toString("hex").toUpperCase(); // 10 chars
}

function newQrToken(): string {
  // Token secreto para QR (base64url, sin padding)
  return randomBytes(24).toString("base64url"); // ~32 chars
}

async function getOrCreateSingleSiteId(): Promise<number> {
  const existing = await garagePrisma.garageSite.findFirst({
    where: { isActive: true },
    orderBy: { id: "asc" },
    select: { id: true },
  });
  if (existing) return existing.id;

  const created = await garagePrisma.garageSite.create({
    data: { name: "Sede Única", isActive: true },
    select: { id: true },
  });
  return created.id;
}

function normalizeVehicleSize(input: unknown): "SMALL" | "MEDIUM" | "LARGE" | null {
  if (input === undefined || input === null || input === "") return null;
  if (typeof input !== "string") return null;
  const v = input.trim().toUpperCase();
  if (v === "SMALL" || v === "MEDIUM" || v === "LARGE") return v;
  return null;
}

function normalizeEntryObservation(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const value = input.trim();
  if (!value) return null;
  return value.slice(0, 500);
}

function parseEnteredAtIso(input: unknown): Date | null {
  if (input === undefined || input === null || input === "") return null;
  if (typeof input !== "string") return null;
  const d = new Date(input);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Hora de entrada editable: no futura (margen reloj) y no anterior a 90 días. */
function validateEnteredAt(enteredAt: Date, now: Date): string | null {
  const maxFutureMs = 2 * 60 * 1000;
  if (enteredAt.getTime() > now.getTime() + maxFutureMs) {
    return "La hora de entrada no puede ser futura.";
  }
  const maxPastMs = 90 * 24 * 60 * 60 * 1000;
  if (enteredAt.getTime() < now.getTime() - maxPastMs) {
    return "La hora de entrada no puede ser anterior a 90 días.";
  }
  return null;
}

async function getOrCreateDefaultRatePlanId(): Promise<number> {
  const existing = await garagePrisma.ratePlan.findUnique({
    where: { code: "DEFAULT" },
    select: { id: true },
  });
  if (existing) return existing.id;

  const created = await garagePrisma.ratePlan.create({
    data: { code: "DEFAULT", name: "Tarifa estándar", currency: "USD", isActive: true },
    select: { id: true },
  });
  return created.id;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "JSON inválido" }, { status: 400 });
  }

  const plate = normalizePlate((body as { plate?: unknown } | null)?.plate);
  if (!plate) {
    return NextResponse.json({ ok: false, error: "Placa requerida" }, { status: 400 });
  }

  const vehicleSize = normalizeVehicleSize((body as { vehicleSize?: unknown } | null)?.vehicleSize);
  const entryObservation = normalizeEntryObservation(
    (body as { entryObservation?: unknown } | null)?.entryObservation,
  );
  const enteredAtFromBody = parseEnteredAtIso((body as { enteredAt?: unknown } | null)?.enteredAt);

  const now = new Date();

  // Si ya existe estadía OPEN para la placa, reutiliza ticket; opcionalmente actualiza hora de entrada.
  const existingOpenByPlate = await garagePrisma.parkingStay.findFirst({
    where: { status: "OPEN", vehicle: { plate } },
    orderBy: { enteredAt: "desc" },
    select: {
      id: true,
      enteredAt: true,
      ticketId: true,
      ticketQrToken: true,
      vehicle: { select: { id: true, plate: true, size: true } },
    },
  });
  if (existingOpenByPlate) {
    let effectiveEnteredAt = existingOpenByPlate.enteredAt;
    if (enteredAtFromBody) {
      const invalid = validateEnteredAt(enteredAtFromBody, now);
      if (invalid) {
        return NextResponse.json({ ok: false, error: invalid }, { status: 400 });
      }
      const updated = await garagePrisma.parkingStay.update({
        where: { id: existingOpenByPlate.id },
        data: { enteredAt: enteredAtFromBody },
        select: { enteredAt: true },
      });
      effectiveEnteredAt = updated.enteredAt;
    }

    const activeSubscription = await garagePrisma.garageSubscription.findFirst({
      where: {
        vehicleId: existingOpenByPlate.vehicle.id,
        status: "ACTIVE",
        startsAt: { lte: now },
        endsAt: { gt: now },
      },
      orderBy: { endsAt: "desc" },
      select: { id: true, endsAt: true },
    });

    return NextResponse.json({
      ok: true,
      reused: true,
      stay: {
        id: existingOpenByPlate.id,
        status: "OPEN",
        enteredAt: effectiveEnteredAt,
        ticketId: existingOpenByPlate.ticketId,
        ticketQrToken: existingOpenByPlate.ticketQrToken,
        entryObservation: null,
      },
      vehicle: {
        id: existingOpenByPlate.vehicle.id,
        plate: existingOpenByPlate.vehicle.plate,
        size: existingOpenByPlate.vehicle.size,
      },
      subscription: activeSubscription
        ? { active: true, id: activeSubscription.id, endsAt: activeSubscription.endsAt }
        : { active: false },
    });
  }

  const siteId = await getOrCreateSingleSiteId();

  const vehicle = await garagePrisma.garageVehicle.upsert({
    where: { plate },
    create: { plate, ...(vehicleSize ? { size: vehicleSize } : {}) },
    update: vehicleSize ? { size: vehicleSize } : {},
    select: { id: true, plate: true, size: true },
  });

  // Mantener estado consistente: todo ACTIVE vencido pasa a EXPIRED antes de evaluar vigencia.
  await garagePrisma.garageSubscription.updateMany({
    where: { vehicleId: vehicle.id, status: "ACTIVE", endsAt: { lte: now } },
    data: { status: "EXPIRED" },
  });

  const activeSubscription = await garagePrisma.garageSubscription.findFirst({
    where: {
      vehicleId: vehicle.id,
      status: "ACTIVE",
      startsAt: { lte: now },
      endsAt: { gt: now },
    },
    orderBy: { endsAt: "desc" },
    select: { id: true, endsAt: true, ratePlanId: true },
  });

  const defaultRatePlanId = await getOrCreateDefaultRatePlanId();

  const ticketId = newTicketId();
  const ticketQrToken = newQrToken();

  const enteredAtNew = enteredAtFromBody ?? now;
  if (enteredAtFromBody) {
    const invalid = validateEnteredAt(enteredAtFromBody, now);
    if (invalid) {
      return NextResponse.json({ ok: false, error: invalid }, { status: 400 });
    }
  }

  const stay = await garagePrisma.parkingStay.create({
    data: {
      siteId,
      vehicleId: vehicle.id,
      status: "OPEN",
      enteredAt: enteredAtNew,
      ticketId,
      ticketQrToken,
      ratePlanId: activeSubscription?.ratePlanId ?? defaultRatePlanId,
      appliedSubscriptionId: activeSubscription?.id ?? null,
    },
    select: {
      id: true,
      status: true,
      enteredAt: true,
      ticketId: true,
      ticketQrToken: true,
    },
  });

  if (entryObservation) {
    await garagePrisma.$executeRaw`
      UPDATE "ParkingStay"
      SET "entryObservation" = ${entryObservation}
      WHERE "id" = ${stay.id}
    `;
  }

  return NextResponse.json({
    ok: true,
    reused: false,
    stay: { ...stay, entryObservation: entryObservation ?? null },
    vehicle: { id: vehicle.id, plate: vehicle.plate, size: vehicle.size },
    subscription: activeSubscription
      ? { active: true, id: activeSubscription.id, endsAt: activeSubscription.endsAt }
      : { active: false },
  });
}

