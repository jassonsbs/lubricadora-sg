import { NextResponse } from "next/server";

const FIXED_CONVENIOS = [
  {
    id: 1,
    code: "LSG_MENSUAL_10",
    name: "Clientes Lubricadora San Gabriel",
    description: "Descuento exclusivo para mensualidad.",
    isActive: true,
    appliesTo: "MONTHLY_ONLY",
    rules: [{ id: 101, benefitType: "PERCENT_DISCOUNT", value: 10, maxDiscountUsd: null, priority: 0, isActive: true }],
  },
  {
    id: 2,
    code: "LSG_DIARIO_1",
    name: "Convenio diario 50%",
    description: "Descuento del 50% solo para estadía diaria.",
    isActive: true,
    appliesTo: "DAILY_ONLY",
    rules: [{ id: 102, benefitType: "PERCENT_DISCOUNT", value: 50, maxDiscountUsd: null, priority: 0, isActive: true }],
  },
  {
    id: 3,
    code: "LSG_DIARIO_2",
    name: "Convenio diario 100%",
    description: "Descuento del 100% solo para estadía diaria.",
    isActive: true,
    appliesTo: "DAILY_ONLY",
    rules: [{ id: 103, benefitType: "PERCENT_DISCOUNT", value: 100, maxDiscountUsd: null, priority: 0, isActive: true }],
  },
] as const;

export async function GET() {
  return NextResponse.json({ ok: true, convenios: FIXED_CONVENIOS });
}

export async function POST() {
  return NextResponse.json(
    { ok: false, error: "Los convenios son fijos y no se pueden crear/editar desde esta pantalla." },
    { status: 405 },
  );
}

