"use client";

import { BellRing, Handshake, Settings2 } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

type VehicleSize = "SMALL" | "MEDIUM" | "LARGE";
type RuleKind = "DAY_FLAT" | "WEEK_PASS" | "MONTH_PASS";

type TarifaCell = {
  priceUsd: string;
};

const SIZES: Array<{ id: VehicleSize; label: string }> = [
  { id: "SMALL", label: "Pequeño" },
  { id: "MEDIUM", label: "Mediano" },
  { id: "LARGE", label: "Grande" },
];

const KINDS: Array<{ id: RuleKind; label: string }> = [
  { id: "DAY_FLAT", label: "Día" },
  { id: "WEEK_PASS", label: "Semana" },
  { id: "MONTH_PASS", label: "Mes" },
];

function key(kind: RuleKind, size: VehicleSize): string {
  return `${kind}:${size}`;
}

export function GarajeConfiguracionView() {
  const [rates, setRates] = useState<Record<string, TarifaCell>>({});
  const [ratesLoading, setRatesLoading] = useState(false);
  const [reminderLoading, setReminderLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const conveniosFijos: Array<{ code: string; name: string; ruleLabel: string; note: string }> = [
    {
      code: "LSG_MENSUAL_10",
      name: "Clientes Lubricadora San Gabriel",
      ruleLabel: "PERCENT_DISCOUNT = 10 (solo mensualidad)",
      note: "Aplica exclusivamente a mensualidad.",
    },
    {
      code: "LSG_DIARIO_1",
      name: "Descuento diario 50%",
      ruleLabel: "PERCENT_DISCOUNT = 50 (solo diario)",
      note: "Aplica solo a estadías diarias.",
    },
    {
      code: "LSG_DIARIO_2",
      name: "Descuento diario 100%",
      ruleLabel: "PERCENT_DISCOUNT = 100 (solo diario)",
      note: "Aplica solo a estadías diarias.",
    },
  ];

  const [daysAhead, setDaysAhead] = useState("3");

  async function loadTarifas() {
    setRatesLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/garaje/tarifas");
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        rates?: Record<string, { priceUsd: number } | null>;
      };
      if (!data.ok || !data.rates) {
        setError(data.error ?? "No se pudo cargar tarifas.");
        return;
      }
      const next: Record<string, TarifaCell> = {};
      for (const kindDef of KINDS) {
        for (const sizeDef of SIZES) {
          const cell = data.rates[key(kindDef.id, sizeDef.id)];
          next[key(kindDef.id, sizeDef.id)] = {
            priceUsd: cell ? String(cell.priceUsd) : "",
          };
        }
      }
      setRates(next);
    } catch {
      setError("Error de red cargando tarifas.");
    } finally {
      setRatesLoading(false);
    }
  }

  useEffect(() => {
    void loadTarifas();
  }, []);

  async function saveTarifas() {
    setError(null);
    setSuccess(null);
    const entries = [];
    for (const kindDef of KINDS) {
      for (const sizeDef of SIZES) {
        const cell = rates[key(kindDef.id, sizeDef.id)];
        const num = Number(cell?.priceUsd ?? "");
        if (!Number.isFinite(num) || num < 0) {
          setError(`Tarifa inválida para ${kindDef.label} · ${sizeDef.label}.`);
          return;
        }
        entries.push({
          kind: kindDef.id,
          vehicleSize: sizeDef.id,
          priceUsd: num,
        });
      }
    }
    setRatesLoading(true);
    try {
      const res = await fetch("/api/garaje/tarifas", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ entries }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!data.ok) {
        setError(data.error ?? "No se pudo guardar tarifas.");
        return;
      }
      setSuccess("Tarifas guardadas correctamente.");
      await loadTarifas();
    } catch {
      setError("Error de red guardando tarifas.");
    } finally {
      setRatesLoading(false);
    }
  }

  async function runReminders() {
    setError(null);
    setSuccess(null);
    const d = Number(daysAhead);
    if (!Number.isFinite(d) || d < 0 || d > 30) {
      setError("daysAhead debe estar entre 0 y 30.");
      return;
    }
    setReminderLoading(true);
    try {
      const res = await fetch("/api/garaje/mensualistas/recordatorios/generar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ daysAhead: d }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        candidates?: number;
        created?: { total: number };
      };
      if (!data.ok) {
        setError(data.error ?? "No se pudo ejecutar recordatorios.");
        return;
      }
      setSuccess(
        `Recordatorios procesados. Candidatos: ${data.candidates ?? 0}, nuevos en outbox: ${data.created?.total ?? 0}.`,
      );
    } catch {
      setError("Error de red ejecutando recordatorios.");
    } finally {
      setReminderLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-6 pb-16 pt-8 sm:px-8 sm:pb-24 sm:pt-12">
      <div className="space-y-6">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-50 ring-1 ring-slate-200/80 shadow-sm">
              <Settings2 className="h-6 w-6 text-primary" strokeWidth={1.75} aria-hidden />
            </span>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl">
                Configuración garaje
              </h1>
              <p className="mt-2 max-w-2xl text-slate-500">
                Tarifas por tamaño, convenios y parámetros operativos de recordatorios.
              </p>
            </div>
          </div>
        </div>

      {error ? (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200/80">{error}</p>
      ) : null}
      {success ? (
        <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 ring-1 ring-emerald-200/80">
          {success}
        </p>
      ) : null}

      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <Settings2 className="h-4 w-4 text-cian-electrico" />
          <h2 className="text-base font-semibold text-brand-inkStrong">Tarifas por tamaño (día/semana/mes)</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wide text-brand-inkMuted">
                <th className="px-2 py-2">Periodo</th>
                {SIZES.map((s) => (
                  <th key={s.id} className="px-2 py-2">
                    {s.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {KINDS.map((k) => (
                <tr key={k.id} className="border-b border-slate-100">
                  <td className="px-2 py-2 font-medium text-brand-inkStrong">{k.label}</td>
                  {SIZES.map((s) => {
                    const kx = key(k.id, s.id);
                    const cell = rates[kx] ?? { priceUsd: "" };
                    return (
                      <td key={kx} className="px-2 py-2">
                        <div className="flex flex-col gap-1">
                          <input
                            inputMode="decimal"
                            value={cell.priceUsd}
                            onChange={(e) =>
                              setRates((prev) => ({
                                ...prev,
                                [kx]: { ...cell, priceUsd: e.target.value },
                              }))
                            }
                            placeholder="0.00"
                            className="h-9 rounded-lg border border-slate-200 px-2 text-sm outline-none focus:border-cian-electrico focus:ring-2 focus:ring-cian-electrico/20"
                          />
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Button type="button" className="mt-4" onClick={() => void saveTarifas()} disabled={ratesLoading}>
          {ratesLoading ? "Guardando..." : "Guardar tarifas"}
        </Button>
      </section>

      <section className="mt-8 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <Handshake className="h-4 w-4 text-cian-electrico" />
          <h2 className="text-base font-semibold text-brand-inkStrong">Convenios fijos</h2>
        </div>
        <div className="space-y-2">
          {conveniosFijos.map((c) => (
            <div
              key={c.code}
              className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-sm"
            >
              <p className="font-semibold text-brand-inkStrong">
                {c.code} · {c.name}
              </p>
              <p className="text-xs text-brand-inkMuted">
                Estado: Activo · Regla actual: {c.ruleLabel}
              </p>
              <p className="text-xs text-brand-inkSubtle">{c.note}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-8 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <BellRing className="h-4 w-4 text-cian-electrico" />
          <h2 className="text-base font-semibold text-brand-inkStrong">
            Parámetros operativos (recordatorios)
          </h2>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="text-sm text-brand-inkMuted">
            Avisar con{" "}
            <input
              inputMode="numeric"
              value={daysAhead}
              onChange={(e) => setDaysAhead(e.target.value)}
              className="mx-2 h-9 w-20 rounded-lg border border-slate-200 px-2 text-center text-sm outline-none focus:border-cian-electrico focus:ring-2 focus:ring-cian-electrico/20"
            />{" "}
            días de anticipación
          </label>
          <Button type="button" onClick={() => void runReminders()} disabled={reminderLoading}>
            {reminderLoading ? "Procesando..." : "Ejecutar recordatorios ahora"}
          </Button>
        </div>
      </section>
      </div>
    </div>
  );
}
