"use client";

import {
  Banknote,
  CarFront,
  Landmark,
  QrCode,
  RefreshCw,
  Search,
  CircleDollarSign,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Select, type SelectOption } from "@/components/ui/select";
import { cn } from "@/lib/utils";

type PaymentMethod = "CASH" | "TRANSFER";

type PreviewJson = {
  ok: boolean;
  error?: string;
  stay?: {
    id: string;
    ticketId: string | null;
    ticketQrToken: string | null;
    enteredAt: string;
    vehicle: { id: number; plate: string; size: string };
  };
  timing?: {
    now: string;
    durationMinutes: number;
    durationLabel: string;
  };
  pricing?: {
    baseUsd: number;
    discountUsd: number;
    totalUsd: number;
    appliedRuleKind: string | null;
    notes: string;
    roundingRule: string;
  };
  agreement?: {
    appliedAgreementId: number;
    agreementCode: string;
  } | null;
};

type CheckoutJson = {
  ok: boolean;
  error?: string;
  stay?: {
    id: string;
    status: string;
    chargedUsd: number;
    chargedCurrency: string;
  };
  payment?: {
    id: string;
    method: string;
    amountUsd: number;
  } | null;
};

type DayReportJson = {
  ok: boolean;
  error?: string;
  payments?: Array<{
    id: string;
    createdAt: string;
    method: string;
    amountUsd: number;
    currency: string;
    stay: {
      id: string;
      ticketId: string | null;
      plate: string;
    };
  }>;
};

type ConvenioOption = {
  id: number;
  code: string;
  name: string;
  isActive: boolean;
  appliesTo?: "DAILY_ONLY" | "MONTHLY_ONLY";
};

type PatioItemJson = {
  stayId: string;
  plate: string;
  vehicleSize: string;
  enteredAt: string;
  subscription: { active: boolean; endsAt: string | null };
};

function money(value: number): string {
  return new Intl.NumberFormat("es-EC", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function dt(value: string): string {
  return new Date(value).toLocaleString("es-EC", { dateStyle: "short", timeStyle: "short" });
}

function dateYmdEcuador(now = new Date()): string {
  const local = new Date(now.getTime() - 5 * 60 * 60 * 1000);
  const y = local.getUTCFullYear();
  const m = String(local.getUTCMonth() + 1).padStart(2, "0");
  const d = String(local.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function sanitizePlateInput(raw: string): string {
  const ascii = raw
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const chars = ascii.replace(/[^A-Z0-9]/g, "").split("");

  let out = "";
  for (const ch of chars) {
    if (out.length < 3) {
      if (/[A-Z]/.test(ch)) out += ch;
      continue;
    }
    if (out.length < 7) {
      if (/\d/.test(ch)) out += ch;
      if (out.length === 7) break;
    }
  }
  return out;
}

export function GarajeCheckoutView() {
  const searchParams = useSearchParams();
  const [q, setQ] = useState("");
  const [agreementCode, setAgreementCode] = useState("");
  const [convenios, setConvenios] = useState<ConvenioOption[]>([]);
  const [loadingConvenios, setLoadingConvenios] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [closing, setClosing] = useState(false);
  const [preview, setPreview] = useState<PreviewJson | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");
  const [transferReference, setTransferReference] = useState("");
  const [recentPayments, setRecentPayments] = useState<DayReportJson["payments"]>([]);
  const [loadingRecentPayments, setLoadingRecentPayments] = useState(false);
  const [patioItems, setPatioItems] = useState<PatioItemJson[]>([]);
  const [loadingPatio, setLoadingPatio] = useState(false);

  const needsPaymentMethod = useMemo(() => (preview?.pricing?.totalUsd ?? 0) > 0, [preview]);

  const loadPatio = useCallback(async () => {
    setLoadingPatio(true);
    try {
      const res = await fetch("/api/garaje/patio");
      const data = (await res.json()) as { ok?: boolean; items?: PatioItemJson[] };
      if (data.ok) setPatioItems(data.items ?? []);
    } finally {
      setLoadingPatio(false);
    }
  }, []);

  const patioFiltered = useMemo(() => {
    const needle = q.trim().toUpperCase().replace(/-/g, "");
    if (!needle) return patioItems;
    return patioItems.filter((i) => i.plate.includes(needle));
  }, [patioItems, q]);
  const convenioOptions = useMemo<SelectOption[]>(
    () => [
      { value: "", label: "Sin convenio" },
      ...convenios.map((c) => ({ value: c.code, label: `${c.code} · ${c.name}` })),
    ],
    [convenios],
  );

  useEffect(() => {
    const loadConvenios = async () => {
      setLoadingConvenios(true);
      try {
        const res = await fetch("/api/garaje/convenios");
        const data = (await res.json()) as {
          ok: boolean;
          convenios?: Array<{
            id: number;
            code: string;
            name: string;
            isActive: boolean;
            appliesTo?: "DAILY_ONLY" | "MONTHLY_ONLY";
          }>;
        };
        if (data.ok) {
          setConvenios((data.convenios ?? []).filter((c) => c.isActive && c.appliesTo !== "MONTHLY_ONLY"));
        }
      } finally {
        setLoadingConvenios(false);
      }
    };
    void loadConvenios();
  }, []);

  async function loadRecentPayments() {
    setLoadingRecentPayments(true);
    try {
      const date = dateYmdEcuador();
      const res = await fetch(`/api/garaje/reportes/dia?date=${date}`);
      const data = (await res.json()) as DayReportJson;
      if (!data.ok) return;
      const last = [...(data.payments ?? [])].reverse().slice(0, 8);
      setRecentPayments(last);
    } finally {
      setLoadingRecentPayments(false);
    }
  }

  useEffect(() => {
    void loadRecentPayments();
  }, []);

  useEffect(() => {
    void loadPatio();
  }, [loadPatio]);

  async function loadPreview(queryOverride?: string) {
    setSuccess(null);
    setError(null);
    const query = (queryOverride ?? q).trim();
    if (!query) {
      setError("Ingresa una placa o token QR.");
      return;
    }
    setLoadingPreview(true);
    try {
      const params = new URLSearchParams({ q: query });
      if (agreementCode.trim()) {
        params.set("agreementCode", agreementCode.trim().toUpperCase());
      }
      const res = await fetch(`/api/garaje/checkout?${params.toString()}`);
      const data = (await res.json()) as PreviewJson;
      if (!data.ok) {
        setPreview(null);
        setError(data.error ?? "No se pudo calcular el cobro.");
        return;
      }
      setPreview(data);
    } catch {
      setError("No se pudo conectar. Intenta nuevamente.");
    } finally {
      setLoadingPreview(false);
    }
  }

  useEffect(() => {
    const qFromUrl = sanitizePlateInput(searchParams.get("q") ?? "");
    if (!qFromUrl) return;
    setQ(qFromUrl);
    void loadPreview(qFromUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  async function closeStay() {
    if (!preview?.stay) return;
    setError(null);
    setSuccess(null);
    if (needsPaymentMethod && paymentMethod === "TRANSFER" && !transferReference.trim()) {
      setError("Ingresa el número de comprobante para transferencia.");
      return;
    }
    setClosing(true);
    try {
      const res = await fetch("/api/garaje/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ticketQrToken: preview.stay.ticketQrToken,
          ...(agreementCode.trim() ? { agreementCode: agreementCode.trim().toUpperCase() } : {}),
          ...(needsPaymentMethod
            ? {
                paymentMethod,
                ...(paymentMethod === "TRANSFER" && transferReference.trim()
                  ? { reference: transferReference.trim() }
                  : {}),
              }
            : {}),
        }),
      });
      const data = (await res.json()) as CheckoutJson;
      if (!data.ok) {
        setError(data.error ?? "No se pudo cerrar la estadía.");
        return;
      }
      setSuccess(
        `Cobro registrado y estadía cerrada. Total: ${money(data.stay?.chargedUsd ?? 0)} (${data.payment?.method ?? "SIN COBRO"}).`,
      );
      setPreview(null);
      setQ("");
      setAgreementCode("");
      setTransferReference("");
      await loadRecentPayments();
      await loadPatio();
    } catch {
      setError("Error de red al cerrar la estadía.");
    } finally {
      setClosing(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-6 pb-16 pt-8 sm:px-8 sm:pb-24 sm:pt-12">
      <div className="mb-6">
        <Link
          href="/garaje"
          className="inline-flex items-center gap-1 text-sm font-medium text-brand-inkMuted transition-colors hover:text-brand-inkStrong"
        >
          ← Dashboard garaje
        </Link>
      </div>

      <div className="space-y-6">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-50 ring-1 ring-slate-200/80 shadow-sm">
              <CircleDollarSign className="h-6 w-6 text-primary" strokeWidth={1.75} aria-hidden />
            </span>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl">Salida y cobro</h1>
              <p className="mt-2 max-w-2xl text-slate-500">
                Busca por placa, aplica convenio y cierra la estadía con cobro.
              </p>
            </div>
          </div>
        </div>

      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
        <label htmlFor="checkout-search" className="mb-2 block text-sm font-medium text-brand-inkStrong">
          Placa o token QR
        </label>
        <p className="mb-3 text-xs text-brand-inkMuted">
          Se listan los vehículos con estadía abierta en patio; elige uno o escribe / pega el token QR.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="checkout-search"
            list="checkout-patio-plates"
            value={q}
            onChange={(e) => setQ(sanitizePlateInput(e.target.value))}
            onKeyDown={(e) => {
              if (e.key === "Enter") void loadPreview();
            }}
            placeholder="Ej. ABC1111"
            className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-brand-inkStrong shadow-sm outline-none transition-[box-shadow,border-color] placeholder:text-brand-inkFaint focus:border-cian-electrico focus:ring-2 focus:ring-cian-electrico/25"
          />
          <datalist id="checkout-patio-plates">
            {patioItems.map((item) => (
              <option key={item.stayId} value={item.plate} />
            ))}
          </datalist>
          <Button
            type="button"
            className="h-12 gap-2 px-5"
            disabled={loadingPreview}
            onClick={() => void loadPreview()}
          >
            <Search className="h-4 w-4" />
            {loadingPreview ? "Buscando..." : "Buscar"}
          </Button>
        </div>

        {!(preview?.ok && preview.stay) ? (
          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-brand-inkMuted">
              En patio ahora
              {patioItems.length > 0 ? (
                <span className="ml-1.5 font-normal normal-case text-brand-inkSubtle">
                  ({patioFiltered.length}
                  {q.trim() ? ` de ${patioItems.length}` : ""})
                </span>
              ) : null}
            </p>
            {loadingPatio && patioItems.length === 0 ? (
              <p className="text-sm text-brand-inkMuted">Cargando vehículos en patio…</p>
            ) : patioItems.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50/80 px-3 py-3 text-sm text-brand-inkMuted">
                No hay vehículos en patio en este momento.
              </p>
            ) : patioFiltered.length === 0 ? (
              <p className="text-sm text-brand-inkMuted">Ninguna placa coincide con lo escrito. Prueba otra búsqueda o pega el token QR.</p>
            ) : (
              <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-slate-50/50">
                <div className="max-h-56 overflow-y-auto overscroll-y-contain [scrollbar-gutter:stable]">
                  <ul className="divide-y divide-slate-100">
                    {patioFiltered.map((item) => (
                      <li key={item.stayId} className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setQ(item.plate);
                            void loadPreview(item.plate);
                          }}
                          className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-white"
                        >
                          <CarFront className="h-4 w-4 shrink-0 text-brand-inkMuted" strokeWidth={1.75} aria-hidden />
                          <div className="min-w-0 flex-1">
                            <p className="font-mono text-sm font-semibold tracking-wide text-brand-inkStrong">
                              {item.plate}
                            </p>
                            <p className="text-xs text-brand-inkMuted">
                              Entrada {dt(item.enteredAt)}
                              {item.subscription.active ? (
                                <span className="ml-2 rounded-md bg-emerald-100 px-1.5 py-0.5 font-medium text-emerald-800">
                                  Mensualista
                                </span>
                              ) : null}
                            </p>
                          </div>
                        </button>
                        <Button
                          type="button"
                          variant="secondary"
                          className="my-1.5 mr-2 h-8 shrink-0 gap-1 px-2.5 text-xs font-semibold text-slate-900"
                          onClick={() => {
                            setQ(item.plate);
                            void loadPreview(item.plate);
                          }}
                        >
                          <CircleDollarSign className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden />
                          Cobrar
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </section>

      {error ? (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200/80">{error}</p>
      ) : null}
      {success ? (
        <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 ring-1 ring-emerald-200/80">
          {success}
        </p>
      ) : null}

      {preview?.ok && preview.stay && preview.timing && preview.pricing ? (
        <section className="mt-6 space-y-6">
          <article className="rounded-2xl border border-cian-electrico/30 bg-cian-electrico/5 p-5 shadow-sm sm:p-6">
            <p className="text-xs font-medium uppercase tracking-wide text-brand-inkMuted">Resumen inmediato</p>
            <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-mono text-xl font-semibold tracking-wide text-brand-inkStrong">
                  {preview.stay.vehicle.plate}
                </p>
                <p className="text-xs text-brand-inkMuted">
                  {preview.timing.durationLabel} · Entrada {dt(preview.stay.enteredAt)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-brand-inkMuted">Total a cobrar ahora</p>
                <p className="text-2xl font-bold text-brand-inkStrong">{money(preview.pricing.totalUsd)}</p>
              </div>
            </div>
          </article>

          <article className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-5 shadow-sm sm:p-6">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-brand-inkMuted">Vehículo</p>
                <p className="mt-1 font-mono text-2xl font-semibold tracking-wide text-brand-inkStrong">
                  {preview.stay.vehicle.plate}
                </p>
                <p className="mt-1 text-xs text-brand-inkMuted">Ticket: {preview.stay.ticketId ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-brand-inkMuted">Tiempo</p>
                <p className="mt-1 text-lg font-semibold text-brand-inkStrong">{preview.timing.durationLabel}</p>
                <p className="mt-1 text-xs text-brand-inkMuted">
                  Entrada: {dt(preview.stay.enteredAt)} · Ahora: {dt(preview.timing.now)}
                </p>
              </div>
            </div>
          </article>

          <article className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-base font-semibold text-brand-inkStrong">Cálculo y convenio</h2>
            <p className="mt-1 text-xs text-brand-inkMuted">{preview.pricing.roundingRule}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                <p className="text-xs text-brand-inkMuted">Base</p>
                <p className="text-lg font-semibold text-brand-inkStrong">{money(preview.pricing.baseUsd)}</p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                <p className="text-xs text-brand-inkMuted">Descuento</p>
                <p className="text-lg font-semibold text-emerald-700">-{money(preview.pricing.discountUsd)}</p>
              </div>
              <div className="rounded-xl border border-cian-electrico/30 bg-cian-electrico/5 p-3">
                <p className="text-xs text-brand-inkMuted">Total a cobrar</p>
                <p className="text-lg font-bold text-brand-inkStrong">{money(preview.pricing.totalUsd)}</p>
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Select
                  ariaLabel="Seleccionar convenio"
                  options={convenioOptions}
                  value={agreementCode}
                  onChange={setAgreementCode}
                  menuPlacement="auto"
                />
              </div>
              <Button
                type="button"
                variant="secondary"
                className="h-11 shrink-0"
                onClick={() => void loadPreview()}
                disabled={loadingPreview || loadingConvenios}
              >
                Aplicar convenio
              </Button>
              <div className="sm:col-span-3">
                <Link
                  href="/garaje/configuracion"
                  className="text-xs font-medium text-cian-electrico transition-colors hover:text-cian-electrico/80"
                >
                  Configurar convenios
                </Link>
              </div>
            </div>
          </article>

          <article className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-base font-semibold text-brand-inkStrong">Método de pago</h2>
            <p className="mt-1 text-xs text-brand-inkMuted">
              Selección rápida de cobro. Si el total es $0.00, el cierre no requiere método.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPaymentMethod("CASH")}
                className={cn(
                  "flex h-16 items-center justify-center gap-2 rounded-xl border text-base font-semibold transition-colors",
                  paymentMethod === "CASH"
                    ? "border-cian-electrico bg-cian-electrico/10 text-brand-inkStrong ring-1 ring-cian-electrico/30"
                    : "border-slate-200 bg-white text-brand-ink hover:border-slate-300",
                )}
              >
                <Banknote className="h-5 w-5" />
                Efectivo
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod("TRANSFER")}
                className={cn(
                  "flex h-16 items-center justify-center gap-2 rounded-xl border text-base font-semibold transition-colors",
                  paymentMethod === "TRANSFER"
                    ? "border-cian-electrico bg-cian-electrico/10 text-brand-inkStrong ring-1 ring-cian-electrico/30"
                    : "border-slate-200 bg-white text-brand-ink hover:border-slate-300",
                )}
              >
                <Landmark className="h-5 w-5" />
                Transferencia
              </button>
            </div>

            {needsPaymentMethod && paymentMethod === "TRANSFER" ? (
              <div className="mt-4">
                <label htmlFor="transfer-reference" className="mb-2 block text-sm font-medium text-brand-inkStrong">
                  Nº de comprobante
                </label>
                <input
                  id="transfer-reference"
                  value={transferReference}
                  onChange={(e) => setTransferReference(e.target.value)}
                  placeholder="Ej. 00012345"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-brand-inkStrong shadow-sm outline-none transition-[box-shadow,border-color] placeholder:text-brand-inkFaint focus:border-cian-electrico focus:ring-2 focus:ring-cian-electrico/25"
                />
                <p className="mt-1 text-xs text-brand-inkMuted">Se guarda junto al pago para auditoría.</p>
              </div>
            ) : null}

            <Button
              type="button"
              className="mt-5 h-12 w-full gap-2 text-base font-semibold"
              onClick={() => void closeStay()}
              disabled={closing || (needsPaymentMethod && !paymentMethod)}
            >
              <QrCode className="h-4 w-4" />
              {closing ? "Cerrando estadía..." : "Cobrar y cerrar estadía"}
            </Button>
          </article>
        </section>
      ) : null}

      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-brand-inkStrong">Últimos cobros realizados</h2>
            <p className="text-xs text-brand-inkMuted">Historial rápido del día para auditoría operativa.</p>
          </div>
          <Button
            type="button"
            variant="secondary"
            className="h-9 gap-1.5 px-3 text-xs"
            onClick={() => void loadRecentPayments()}
            disabled={loadingRecentPayments}
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5 shrink-0", loadingRecentPayments && "animate-spin")}
              strokeWidth={2}
              aria-hidden
            />
            {loadingRecentPayments ? "Actualizando..." : "Actualizar"}
          </Button>
        </div>
        {loadingRecentPayments ? (
          <p className="text-sm text-brand-inkMuted">Cargando cobros...</p>
        ) : recentPayments && recentPayments.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wide text-brand-inkMuted">
                  <th className="px-2 py-2.5">Hora</th>
                  <th className="px-2 py-2.5">Placa</th>
                  <th className="px-2 py-2.5">Ticket</th>
                  <th className="px-2 py-2.5">Método</th>
                  <th className="px-2 py-2.5 text-right">Monto</th>
                </tr>
              </thead>
              <tbody>
                {recentPayments.map((p) => (
                  <tr key={p.id} className="border-b border-slate-100 text-brand-ink">
                    <td className="px-2 py-2.5 text-xs">{dt(p.createdAt)}</td>
                    <td className="px-2 py-2.5 font-mono font-semibold tracking-wide">{p.stay.plate}</td>
                    <td className="px-2 py-2.5 text-xs">{p.stay.ticketId ?? "—"}</td>
                    <td className="px-2 py-2.5 text-xs">{p.method}</td>
                    <td className="px-2 py-2.5 text-right font-semibold">{money(p.amountUsd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-brand-inkMuted">Aún no hay cobros registrados hoy.</p>
        )}
      </section>
      </div>
    </div>
  );
}
