import { NextResponse } from "next/server";

import { garagePrisma } from "@/lib/prisma-garaje";

type RuleKind = "DAY_FLAT" | "WEEK_PASS" | "MONTH_PASS";
type VehicleSize = "SMALL" | "MEDIUM" | "LARGE";

const RULE_KINDS: RuleKind[] = ["DAY_FLAT", "WEEK_PASS", "MONTH_PASS"];
const VEHICLE_SIZES: VehicleSize[] = ["SMALL", "MEDIUM", "LARGE"];

function ruleKey(kind: RuleKind, size: VehicleSize): string {
  return `${kind}:${size}`;
}

async function getOrCreateDefaultRatePlanId(): Promise<number> {
  const byCode = await garagePrisma.ratePlan.findUnique({
    where: { code: "DEFAULT" },
    select: { id: true },
  });
  if (byCode) return byCode.id;

  const created = await garagePrisma.ratePlan.create({
    data: { code: "DEFAULT", name: "Tarifa estándar", currency: "USD", isActive: true },
    select: { id: true },
  });
  return created.id;
}

export async function GET() {
  const ratePlanId = await getOrCreateDefaultRatePlanId();
  const rules = await garagePrisma.rateRule.findMany({
    where: { ratePlanId, isActive: true, kind: { in: RULE_KINDS } },
    orderBy: [{ kind: "asc" }, { vehicleSize: "asc" }, { id: "desc" }],
    select: {
      id: true,
      kind: true,
      vehicleSize: true,
      priceUsd: true,
      priority: true,
    },
  });

  const map: Record<string, { id: number; priceUsd: number } | null> = {};
  for (const kind of RULE_KINDS) {
    for (const size of VEHICLE_SIZES) {
      const best =
        rules.find((r) => r.kind === kind && r.vehicleSize === size) ??
        rules.find((r) => r.kind === kind && r.vehicleSize == null) ??
        null;
      map[ruleKey(kind, size)] = best
        ? {
            id: best.id,
            priceUsd: typeof best.priceUsd === "number" ? best.priceUsd : best.priceUsd?.toNumber() ?? 0,
          }
        : null;
    }
  }

  return NextResponse.json({
    ok: true,
    ratePlanId,
    rates: map,
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "JSON inválido" }, { status: 400 });
  }

  const entries = (body as { entries?: unknown } | null)?.entries;
  if (!Array.isArray(entries) || entries.length === 0) {
    return NextResponse.json({ ok: false, error: "entries requerido" }, { status: 400 });
  }

  const parsed = entries
    .map((e) => {
      const kind = typeof e?.kind === "string" ? e.kind.toUpperCase() : "";
      const vehicleSize = typeof e?.vehicleSize === "string" ? e.vehicleSize.toUpperCase() : "";
      const priceUsd = Number(e?.priceUsd);
      if (
        !RULE_KINDS.includes(kind as RuleKind) ||
        !VEHICLE_SIZES.includes(vehicleSize as VehicleSize) ||
        !Number.isFinite(priceUsd) ||
        priceUsd < 0
      ) {
        return null;
      }
      return {
        kind: kind as RuleKind,
        vehicleSize: vehicleSize as VehicleSize,
        priceUsd,
      };
    })
    .filter((x): x is { kind: RuleKind; vehicleSize: VehicleSize; priceUsd: number } =>
      Boolean(x),
    );

  if (parsed.length === 0) {
    return NextResponse.json({ ok: false, error: "No hay entries válidos" }, { status: 400 });
  }

  const ratePlanId = await getOrCreateDefaultRatePlanId();
  const updated = await garagePrisma.$transaction(async (tx) => {
    let count = 0;
    for (const p of parsed) {
      const existing = await tx.rateRule.findFirst({
        where: {
          ratePlanId,
          kind: p.kind,
          vehicleSize: p.vehicleSize,
        },
        orderBy: { id: "desc" },
        select: { id: true },
      });

      if (existing) {
        await tx.rateRule.update({
          where: { id: existing.id },
          data: {
            priceUsd: p.priceUsd,
            isActive: true,
          },
        });
      } else {
        await tx.rateRule.create({
          data: {
            ratePlanId,
            kind: p.kind,
            vehicleSize: p.vehicleSize,
            isActive: true,
            priority: 0,
            priceUsd: p.priceUsd,
          },
        });
      }
      count += 1;
    }
    return count;
  });

  return NextResponse.json({
    ok: true,
    updated,
  });
}
