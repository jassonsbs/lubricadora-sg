import { NextResponse } from "next/server";

import { listVehiculosEnPatio } from "@/services/garaje-patio.service";

/** Lista estadías OPEN (vehículos en patio) para búsqueda en salida/cobro. */
export async function GET() {
  try {
    const items = await listVehiculosEnPatio();
    return NextResponse.json({ ok: true, items });
  } catch {
    return NextResponse.json({ ok: false, error: "No se pudo cargar el patio." }, { status: 500 });
  }
}
