import { CalendarClock, Pause } from "lucide-react";
import Link from "next/link";

import { TURNOS_MODULE_PAUSED } from "@/config/feature-flags";

export const metadata = {
  title: "Turnos y pozos · Lubricadora San Gabriel",
};

/** Módulo 03 — Pozos, rampas y agenda. */
export default function TurnosPage() {
  if (TURNOS_MODULE_PAUSED) {
    return (
      <div className="mx-auto max-w-lg px-6 py-16 text-center md:py-24">
        <Pause className="mx-auto h-12 w-12 text-brand-inkFaint" strokeWidth={1.5} />
        <h1 className="mt-6 text-2xl font-semibold text-brand-inkStrong">Módulo en pausa</h1>
        <p className="mt-3 text-brand-inkMuted">
          Gestión de pozos y citas no está activa en la interfaz. Actívala en{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
            src/config/feature-flags.ts
          </code>
          .
        </p>
        <Link
          href="/dashboard"
          className="mt-8 inline-flex rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          Volver al inicio
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-12 md:px-10 md:py-16">
      <CalendarClock className="h-10 w-10 text-primary" strokeWidth={1.5} />
      <h1 className="mt-6 text-2xl font-semibold tracking-tight text-brand-inkStrong">
        Control de pozos
      </h1>
      <p className="mt-3 text-brand-inkMuted">
        Cola en vivo, asignación a rampas y agenda (
        <code className="rounded bg-slate-100 px-1.5 py-0.5 text-sm">ServiceBay</code>,{" "}
        <code className="rounded bg-slate-100 px-1.5 py-0.5 text-sm">Appointment</code>).
      </p>
    </div>
  );
}
