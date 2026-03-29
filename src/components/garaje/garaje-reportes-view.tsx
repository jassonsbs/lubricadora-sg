"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { BarChart3 } from "lucide-react";

type ByMethod = { method: string; amountUsd: number; count?: number };

type PaymentsReportResponse = {
  ok: boolean;
  error?: string;
  mix?: { mensualistasUsd: number; visitantesUsd: number };
  voided?: { count: number };
  totals?: {
    currency: string;
    amountUsd: number;
    count: number;
    averageTicketUsd?: number;
    growthPctVsPrevious?: number | null;
    byMethod: ByMethod[];
  };
  days?: Array<{ date: string; amountUsd: number; count: number; byMethod: ByMethod[] }>;
};


function money(v: number): string {
  return new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" }).format(v);
}

function todayYmd(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function monthYm(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function GarajeReportesView() {
  const [mode, setMode] = useState<"DAY" | "RANGE" | "MONTH">("DAY");
  const [date, setDate] = useState(todayYmd());
  const [from, setFrom] = useState(todayYmd());
  const [to, setTo] = useState(todayYmd());
  const [month, setMonth] = useState(monthYm());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<PaymentsReportResponse | null>(null);
  const loadAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    loadAbortRef.current?.abort();
    loadAbortRef.current = null;
    setReport(null);
    setError(null);
    setLoading(false);
  }, [mode]);

  const endpoint = useMemo(() => {
    if (mode === "DAY") return `/api/garaje/reportes/dia?date=${encodeURIComponent(date)}`;
    if (mode === "RANGE")
      return `/api/garaje/reportes/rango?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
    return `/api/garaje/reportes/mensual?month=${encodeURIComponent(month)}`;
  }, [date, from, mode, month, to]);

  async function loadReport() {
    loadAbortRef.current?.abort();
    const ac = new AbortController();
    loadAbortRef.current = ac;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(endpoint, { signal: ac.signal });
      const data = (await res.json()) as PaymentsReportResponse;
      if (ac.signal.aborted) return;
      if (!data.ok) {
        setReport(null);
        setError(data.error ?? "No se pudo cargar reporte.");
        return;
      }
      setReport(data);
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      setError("Error de red al cargar reporte.");
    } finally {
      if (!ac.signal.aborted) setLoading(false);
    }
  }

  const maxDailyAmount = useMemo(
    () => Math.max(1, ...(report?.days?.map((d) => d.amountUsd) ?? [0])),
    [report?.days],
  );
  const mixTotal = (report?.mix?.mensualistasUsd ?? 0) + (report?.mix?.visitantesUsd ?? 0);
  const mixMensualPct = mixTotal > 0 ? ((report?.mix?.mensualistasUsd ?? 0) / mixTotal) * 100 : 0;
  const mixVisitPct = mixTotal > 0 ? ((report?.mix?.visitantesUsd ?? 0) / mixTotal) * 100 : 0;

  return (
    <div className="mx-auto w-full max-w-7xl px-6 pb-16 pt-8 sm:px-8 sm:pb-24 sm:pt-12">
      <div className="space-y-6">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-50 ring-1 ring-slate-200/80 shadow-sm">
              <BarChart3 className="h-6 w-6 text-primary" strokeWidth={1.75} aria-hidden />
            </span>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl">Reportes</h1>
              <p className="mt-2 max-w-2xl text-slate-500">
                Diario, por rango y mensual con desglose por método de pago.
              </p>
            </div>
          </div>
        </div>

      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex flex-wrap gap-2">
          {[
            { id: "DAY", label: "Diario" },
            { id: "RANGE", label: "Rango" },
            { id: "MONTH", label: "Mensual" },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id as "DAY" | "RANGE" | "MONTH")}
              className={`rounded-xl border px-3 py-2 text-sm font-medium ${
                mode === m.id
                  ? "border-cian-electrico bg-cian-electrico/10 text-brand-inkStrong ring-1 ring-cian-electrico/30"
                  : "border-slate-200 bg-white text-brand-ink hover:border-slate-300"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center" aria-label="Filtros del reporte">
          {mode === "DAY" ? (
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-cian-electrico focus:ring-2 focus:ring-cian-electrico/20 sm:max-w-xs"
            />
          ) : null}
          {mode === "RANGE" ? (
            <>
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-cian-electrico focus:ring-2 focus:ring-cian-electrico/20 sm:max-w-[200px]"
              />
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-cian-electrico focus:ring-2 focus:ring-cian-electrico/20 sm:max-w-[200px]"
              />
            </>
          ) : null}
          {mode === "MONTH" ? (
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-cian-electrico focus:ring-2 focus:ring-cian-electrico/20 sm:max-w-xs"
            />
          ) : null}
          <Button type="button" onClick={() => void loadReport()} disabled={loading} className="h-10 shrink-0">
            {loading ? "Cargando..." : "Generar reporte"}
          </Button>
        </div>

        {error ? (
          <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200/80">
            {error}
          </p>
        ) : null}

        {report?.ok && report.totals ? (
          <div className="mt-6 space-y-5">
            <div className="grid gap-4 sm:grid-cols-4">
              <article className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                <p className="text-xs text-brand-inkMuted">Total recaudado</p>
                <p className="mt-1 text-2xl font-semibold text-brand-inkStrong">
                  {money(report.totals.amountUsd)}
                </p>
                {report.totals.growthPctVsPrevious != null ? (
                  <p
                    className={`mt-1 text-xs font-medium ${
                      report.totals.growthPctVsPrevious >= 0 ? "text-emerald-700" : "text-red-700"
                    }`}
                  >
                    {report.totals.growthPctVsPrevious >= 0 ? "+" : ""}
                    {report.totals.growthPctVsPrevious.toFixed(1)}% vs periodo anterior
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-brand-inkMuted">Sin base de comparación previa</p>
                )}
              </article>
              <article className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                <p className="text-xs text-brand-inkMuted">Cobros</p>
                <p className="mt-1 text-2xl font-semibold text-brand-inkStrong">{report.totals.count}</p>
              </article>
              <article className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                <p className="text-xs text-brand-inkMuted">Ticket promedio</p>
                <p className="mt-1 text-2xl font-semibold text-brand-inkStrong">
                  {money(report.totals.averageTicketUsd ?? 0)}
                </p>
              </article>
              <article className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                <p className="text-xs text-brand-inkMuted">Anulados</p>
                <p className="mt-1 text-2xl font-semibold text-red-700">{report.voided?.count ?? 0}</p>
              </article>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-white p-4">
              <p className="mb-2 text-sm font-semibold text-brand-inkStrong">Desglose por método de pago</p>
              {report.totals.byMethod.length === 0 ? (
                <p className="text-sm text-brand-inkMuted">Sin pagos en el período.</p>
              ) : (
                <ul className="space-y-2">
                  {report.totals.byMethod.map((m) => (
                    <li
                      key={m.method}
                      className="flex items-center justify-between rounded-lg border border-slate-200/70 bg-slate-50/60 px-3 py-2 text-sm"
                    >
                      <span className="font-medium text-brand-inkStrong">{m.method}</span>
                      <span className="font-semibold text-brand-inkStrong">{money(m.amountUsd)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div
              className={
                mode === "MONTH" ? "grid gap-4 lg:grid-cols-2" : "grid grid-cols-1 gap-4"
              }
            >
              {mode === "MONTH" && report.days && report.days.length > 0 ? (
                <div className="rounded-xl border border-slate-200/80 bg-white p-4">
                  <p className="mb-2 text-sm font-semibold text-brand-inkStrong">Tendencia diaria</p>
                  <div className="space-y-2">
                    {report.days.map((d) => (
                      <div key={d.date} className="grid grid-cols-[96px_1fr_90px] items-center gap-2 text-xs">
                        <span className="text-brand-inkMuted">{d.date.slice(5)}</span>
                        <div className="h-2.5 rounded bg-slate-100">
                          <div
                            className="h-2.5 rounded bg-cian-electrico"
                            style={{ width: `${(d.amountUsd / maxDailyAmount) * 100}%` }}
                          />
                        </div>
                        <span className="text-right font-semibold text-brand-inkStrong">{money(d.amountUsd)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
              <div className="rounded-xl border border-slate-200/80 bg-white p-4">
                <p className="mb-2 text-sm font-semibold text-brand-inkStrong">Mix de ingresos</p>
                <div className="mb-3 h-3 overflow-hidden rounded-full bg-slate-100">
                  <div className="flex h-full w-full">
                    <div className="h-full bg-cian-electrico" style={{ width: `${mixMensualPct}%` }} />
                    <div className="h-full bg-amber-400" style={{ width: `${mixVisitPct}%` }} />
                  </div>
                </div>
                <div className="space-y-1 text-xs">
                  <p className="flex items-center justify-between">
                    <span className="text-brand-inkMuted">Mensualistas</span>
                    <span className="font-semibold text-brand-inkStrong">
                      {money(report.mix?.mensualistasUsd ?? 0)} ({mixMensualPct.toFixed(1)}%)
                    </span>
                  </p>
                  <p className="flex items-center justify-between">
                    <span className="text-brand-inkMuted">Visitantes diarios</span>
                    <span className="font-semibold text-brand-inkStrong">
                      {money(report.mix?.visitantesUsd ?? 0)} ({mixVisitPct.toFixed(1)}%)
                    </span>
                  </p>
                </div>
              </div>
            </div>

            {mode === "MONTH" && report.days ? (
              <div className="rounded-xl border border-slate-200/80 bg-white p-4">
                <p className="mb-2 text-sm font-semibold text-brand-inkStrong">Desglose diario del mes</p>
                <div className="max-h-72 overflow-auto">
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wide text-brand-inkMuted">
                        <th className="px-2 py-2">Fecha</th>
                        <th className="px-2 py-2">Cobros</th>
                        <th className="px-2 py-2">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.days.map((d) => (
                        <tr key={d.date} className="border-b border-slate-100">
                          <td className="px-2 py-2">{d.date}</td>
                          <td className="px-2 py-2">{d.count}</td>
                          <td className="px-2 py-2 font-medium">{money(d.amountUsd)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </section>
      </div>
    </div>
  );
}
