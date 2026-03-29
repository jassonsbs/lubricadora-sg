"use client";

import { CarFront, Clock3, LogOut } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import type { GarajePatioItem } from "@/services/garaje-patio.service";

function sizeLabel(size: GarajePatioItem["vehicleSize"]): string {
  if (size === "SMALL") return "Pequeño";
  if (size === "LARGE") return "Grande";
  return "Mediano";
}

const MINUTES_PER_DAY = 60 * 24;

function durationLabel(enteredAt: string, nowMs: number): string {
  const enteredMs = new Date(enteredAt).getTime();
  const totalMinutes = Math.max(0, Math.floor((nowMs - enteredMs) / 60000));

  if (totalMinutes >= MINUTES_PER_DAY) {
    const days = Math.floor(totalMinutes / MINUTES_PER_DAY);
    const rem = totalMinutes % MINUTES_PER_DAY;
    const h = Math.floor(rem / 60);
    const m = rem % 60;
    const dayWord = days === 1 ? "día" : "días";
    if (rem === 0) return `${days} ${dayWord}`;
    if (h === 0) return `${days} ${dayWord} ${m} min`;
    if (m === 0) return `${days} ${dayWord} ${h} h`;
    return `${days} ${dayWord} ${h} h ${m} min`;
  }

  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}

function durationMinutes(enteredAt: string, nowMs: number): number {
  const enteredMs = new Date(enteredAt).getTime();
  return Math.max(0, Math.floor((nowMs - enteredMs) / 60000));
}

function durationToneClass(totalMinutes: number): string {
  const days = totalMinutes / (60 * 24);
  if (days > 77) {
    return "bg-red-100 text-red-800 ring-1 ring-red-200";
  }
  if (days > 3) {
    return "bg-amber-100 text-amber-800 ring-1 ring-amber-200";
  }
  if (days < 1) {
    return "bg-slate-100 text-slate-700 ring-1 ring-slate-200";
  }
  return "bg-blue-50 text-blue-700 ring-1 ring-blue-200";
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

// Formato determinístico (Ecuador UTC-05) para evitar mismatch SSR/CSR.
function dtLabel(value: string): string {
  const ms = new Date(value).getTime() - 5 * 60 * 60 * 1000;
  const d = new Date(ms);
  const yy = String(d.getUTCFullYear()).slice(-2);
  const mm = pad2(d.getUTCMonth() + 1);
  const dd = pad2(d.getUTCDate());
  const hh = pad2(d.getUTCHours());
  const min = pad2(d.getUTCMinutes());
  return `${dd}/${mm}/${yy}, ${hh}:${min}`;
}

export function GarajePatioView({
  items,
  initialNowMs,
}: {
  items: GarajePatioItem[];
  initialNowMs: number;
}) {
  const [nowMs, setNowMs] = useState(initialNowMs);

  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(t);
  }, []);

  const total = items.length;
  const mensualistas = useMemo(() => items.filter((i) => i.subscription.active).length, [items]);

  return (
    <div className="mx-auto w-full max-w-6xl px-6 pb-16 pt-8 sm:px-8 sm:pb-24 sm:pt-12">
      <div className="space-y-6">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-50 ring-1 ring-slate-200/80 shadow-sm">
              <CarFront className="h-6 w-6 text-primary" strokeWidth={1.75} aria-hidden />
            </span>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl">Vehículos en patio</h1>
              <p className="mt-2 max-w-2xl text-slate-500">
                Lista de estadías abiertas (`OPEN`) para control operativo en tiempo real.
              </p>
            </div>
          </div>
        </div>

      <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <article className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-brand-inkMuted">Open ahora</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-brand-inkStrong">{total}</p>
        </article>
        <article className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-brand-inkMuted">
            Mensualistas activos
          </p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-emerald-700">{mensualistas}</p>
        </article>
        <article className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-brand-inkMuted">No mensualistas</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-brand-inkStrong">
            {Math.max(0, total - mensualistas)}
          </p>
        </article>
      </section>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-10 text-center">
          <CarFront className="mx-auto h-7 w-7 text-brand-inkFaint" strokeWidth={1.75} />
          <p className="mt-3 text-sm font-medium text-brand-inkStrong">No hay vehículos en patio</p>
          <p className="mt-1 text-xs text-brand-inkMuted">Cuando haya check-in aparecerán aquí.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
          <table className="w-full border-collapse text-sm">
            <thead className="bg-slate-50/90">
              <tr className="text-left text-xs font-semibold uppercase tracking-wide text-brand-inkMuted">
                <th className="px-4 py-3">Placa</th>
                <th className="px-4 py-3">Entrada</th>
                <th className="px-4 py-3">Tiempo acumulado</th>
                <th className="px-4 py-3">Tamaño</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Acción</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.stayId} className="border-t border-slate-100 text-brand-inkStrong">
                  <td className="px-4 py-3 font-mono text-base font-semibold tracking-wide">{item.plate}</td>
                  <td className="px-4 py-3">{dtLabel(item.enteredAt)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-medium ${durationToneClass(
                        durationMinutes(item.enteredAt, nowMs),
                      )}`}
                    >
                      <Clock3 className="h-3.5 w-3.5 text-brand-inkSubtle" strokeWidth={1.75} />
                      {durationLabel(item.enteredAt, nowMs)}
                    </span>
                  </td>
                  <td className="px-4 py-3">{sizeLabel(item.vehicleSize)}</td>
                  <td className="px-4 py-3">
                    {item.subscription.active ? (
                      <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                        Mensualista
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-brand-inkMuted">
                        No mensualista
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/garaje/salida-cobro?q=${encodeURIComponent(item.plate)}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/90 bg-white text-brand-ink shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50"
                      title={`Procesar salida de ${item.plate}`}
                      aria-label={`Procesar salida de ${item.plate}`}
                    >
                      <LogOut className="h-4 w-4" strokeWidth={1.75} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      </div>
    </div>
  );
}
