import Link from "next/link";

import { TallerDashboard } from "@/components/taller/taller-dashboard";
import { getWorkshopStats } from "@/services/taller.actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Órdenes de taller · Lubricadora San Gabriel",
};

/** Módulo 02 — Gestión de taller (órdenes, evidencias, checklist). */
export default async function TallerPage() {
  let washInProgress = 0;
  let oilChangeInProgress = 0;

  try {
    const stats = await getWorkshopStats();
    washInProgress = stats.washInProgress;
    oilChangeInProgress = stats.oilChangeInProgress;
  } catch {
    // Sin DATABASE_URL o BD caída: la UI sigue usable
  }

  return (
    <div className="min-h-full bg-brand-black text-brand-silver">
      <div className="border-b border-brand-charcoal px-6 py-6 md:px-10">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-xl text-white sm:text-2xl">Modo taller</p>
            <p className="text-sm text-brand-silver/80">Recepción · órdenes y checklist</p>
          </div>
          <Link href="/dashboard" className="text-sm text-brand-cyan hover:underline">
            ← Panel ERP
          </Link>
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-6 py-8 md:px-10">
        <TallerDashboard
          washInProgress={washInProgress}
          oilChangeInProgress={oilChangeInProgress}
        />
      </main>
    </div>
  );
}
