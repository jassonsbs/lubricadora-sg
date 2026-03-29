"use client";

import {
  AlertTriangle,
  Banknote,
  CarFront,
  CircleCheck,
  Clock3,
  Landmark,
  LogIn,
  LogOut,
  QrCode,
} from "lucide-react";
import Link from "next/link";
import { type ComponentType, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import type { GarajeDashboardData } from "@/services/garaje-dashboard.service";

function formatMoneyUsd(amount: number): string {
  return new Intl.NumberFormat("es-EC", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

// Formato determinístico (Ecuador UTC-05) para evitar mismatch SSR/CSR.
function formatAsOf(isoDate: string): string {
  const ms = new Date(isoDate).getTime() - 5 * 60 * 60 * 1000;
  const d = new Date(ms);
  const yy = String(d.getUTCFullYear()).slice(-2);
  const mm = pad2(d.getUTCMonth() + 1);
  const dd = pad2(d.getUTCDate());
  const hh = pad2(d.getUTCHours());
  const min = pad2(d.getUTCMinutes());
  return `${dd}/${mm}/${yy}, ${hh}:${min}`;
}

function formatShortDate(isoDate: string): string {
  const ms = new Date(isoDate).getTime() - 5 * 60 * 60 * 1000;
  const d = new Date(ms);
  const yy = String(d.getUTCFullYear()).slice(-2);
  const mm = pad2(d.getUTCMonth() + 1);
  const dd = pad2(d.getUTCDate());
  return `${dd}/${mm}/${yy}`;
}

function DashboardStatCard({
  title,
  value,
  hint,
  icon: Icon,
}: {
  title: string;
  value: string;
  hint: string;
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
}) {
  return (
    <article className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-brand-inkMuted">{title}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-brand-inkStrong">{value}</p>
          <p className="mt-1 text-xs text-brand-inkSubtle">{hint}</p>
        </div>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-50 ring-1 ring-slate-200/80">
          <Icon className="h-5 w-5 text-cian-electrico" strokeWidth={1.8} />
        </span>
      </div>
    </article>
  );
}

const renewInputClass =
  "h-11 w-full rounded-xl border border-slate-200/90 bg-slate-50/80 px-3 text-sm text-brand-inkStrong placeholder:text-brand-inkSubtle outline-none focus:border-slate-300 focus:bg-white focus:ring-2 focus:ring-primary/20";

export function GarajeDashboardView({ data }: { data: GarajeDashboardData }) {
  const [dashboardData, setDashboardData] = useState(data);
  const [rowBusy, setRowBusy] = useState<Record<number, "notify" | "renew" | null>>({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [renewModal, setRenewModal] = useState<{
    subscriptionId: number;
    plate: string;
  } | null>(null);
  const [renewMethod, setRenewMethod] = useState<"CASH" | "TRANSFER">("CASH");
  const [renewReference, setRenewReference] = useState("");
  const autosAhoraLabel = useMemo(
    () => String(dashboardData.occupancy.occupied),
    [dashboardData.occupancy.occupied],
  );

  async function notifyByPlate(subscriptionId: number, plate: string) {
    setFeedback(null);
    setFeedbackError(null);
    setRowBusy((prev) => ({ ...prev, [subscriptionId]: "notify" }));
    try {
      const res = await fetch("/api/garaje/mensualistas/recordatorios/generar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ daysAhead: 3, plate }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string; created?: { total?: number } };
      if (!json.ok) {
        setFeedbackError(json.error ?? "No se pudo generar el recordatorio.");
        return;
      }
      const total = json.created?.total ?? 0;
      setFeedback(
        total > 0
          ? `Recordatorio generado para ${plate}.`
          : `No se crearon notificaciones nuevas para ${plate} (puede que ya existan).`,
      );
    } catch {
      setFeedbackError("Error de red al generar recordatorio.");
    } finally {
      setRowBusy((prev) => ({ ...prev, [subscriptionId]: null }));
    }
  }

  async function renewByPlate(
    subscriptionId: number,
    plate: string,
    paymentMethod: "CASH" | "TRANSFER",
    transferReference: string,
  ) {
    setFeedback(null);
    setFeedbackError(null);
    if (paymentMethod === "TRANSFER" && !transferReference.trim()) {
      setFeedbackError("Ingresa el número de comprobante para transferencia.");
      return;
    }
    setRowBusy((prev) => ({ ...prev, [subscriptionId]: "renew" }));
    try {
      const res = await fetch("/api/garaje/suscripciones/renovar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          plate,
          period: "MONTH",
          paymentMethod,
          ...(paymentMethod === "TRANSFER" && transferReference.trim()
            ? { reference: transferReference.trim() }
            : {}),
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) {
        setFeedbackError(json.error ?? "No se pudo renovar la suscripción.");
        return;
      }

      setRenewModal(null);
      setRenewReference("");
      setDashboardData((prev) => {
        const nextList = prev.alerts.expiringList.filter((item) => item.id !== subscriptionId);
        return {
          ...prev,
          alerts: {
            ...prev.alerts,
            expiringSubscriptions: Math.max(0, prev.alerts.expiringSubscriptions - 1),
            expiringList: nextList,
          },
        };
      });
      setFeedback(`Suscripción de ${plate} renovada.`);
    } catch {
      setFeedbackError("Error de red al renovar suscripción.");
    } finally {
      setRowBusy((prev) => ({ ...prev, [subscriptionId]: null }));
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-6 pb-16 pt-8 sm:px-8 sm:pb-24 sm:pt-12">
      <div className="space-y-6">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-50 ring-1 ring-slate-200/80 shadow-sm">
              <CarFront className="h-6 w-6 text-primary" strokeWidth={1.75} aria-hidden />
            </span>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl">
                Dashboard garaje
              </h1>
              <p className="mt-2 max-w-2xl text-slate-500">
                Operación en tiempo real: ocupación, flujo diario y alertas.
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-brand-inkSubtle">
                <Clock3 className="h-3.5 w-3.5" strokeWidth={1.75} />
                Actualizado: {formatAsOf(dashboardData.asOf)}
              </p>
            </div>
          </div>
        </div>

        <section>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Link
              href="/garaje/recepcion"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-all duration-150 ease-out hover:brightness-105 hover:shadow-md active:scale-[0.99] active:brightness-95 sm:justify-start"
            >
              <QrCode className="h-4 w-4" strokeWidth={1.75} />
              Nuevo check-in
            </Link>
            <Link
              href="/garaje/recepcion"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200/90 bg-white px-4 py-2.5 text-sm font-semibold text-brand-ink shadow-sm transition-all duration-150 ease-out hover:border-slate-300 hover:bg-slate-50 active:bg-slate-100/90 sm:justify-start"
            >
              Consultar ticket / QR
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <DashboardStatCard
            title="Ingreso de hoy"
            value={formatMoneyUsd(dashboardData.revenueToday.amountUsd)}
            hint={`${dashboardData.revenueToday.paymentsCount} cobros registrados`}
            icon={Banknote}
          />
          <DashboardStatCard
            title="Autos en patio ahora"
            value={autosAhoraLabel}
            hint="Estadías abiertas (OPEN)"
            icon={CarFront}
          />
          <DashboardStatCard
            title="Entradas hoy"
            value={String(dashboardData.dayFlow.entries)}
            hint="Corte del día en hora Ecuador"
            icon={LogIn}
          />
          <DashboardStatCard
            title="Salidas hoy"
            value={String(dashboardData.dayFlow.exits)}
            hint="Corte del día en hora Ecuador"
            icon={LogOut}
          />
        </section>

        <section className="mt-6 grid grid-cols-1 gap-6">
        <article className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold tracking-tight text-brand-inkStrong">Alertas operativas</h2>
          <ul className="mt-4 space-y-3">
            <li className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
              {dashboardData.alerts.expiringSubscriptions > 0 ? (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" strokeWidth={1.9} />
              ) : (
                <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" strokeWidth={1.9} />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-brand-inkStrong">Suscripciones por vencer (3 días)</p>
                <p className="text-sm text-brand-inkMuted">
                  {dashboardData.alerts.expiringSubscriptions > 0
                    ? `${dashboardData.alerts.expiringSubscriptions} mensualista(s) requiere(n) gestión de renovación.`
                    : "No hay mensualistas por vencer en los próximos 3 días."}
                </p>
                {feedbackError ? (
                  <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800 ring-1 ring-red-200/80">
                    {feedbackError}
                  </p>
                ) : null}
                {feedback ? (
                  <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800 ring-1 ring-emerald-200/80">
                    {feedback}
                  </p>
                ) : null}
                {dashboardData.alerts.expiringList.length > 0 ? (
                  <div className="mt-3 w-full overflow-hidden rounded-xl border border-slate-200/90 bg-white">
                    <table className="w-full border-collapse text-xs">
                      <thead className="bg-slate-50/90">
                        <tr className="text-left font-semibold uppercase tracking-wide text-brand-inkMuted">
                          <th className="px-3 py-2">Placa</th>
                          <th className="px-3 py-2">Cliente</th>
                          <th className="px-3 py-2">Vence</th>
                          <th className="px-3 py-2 text-right">Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dashboardData.alerts.expiringList.map((item) => (
                          <tr key={item.id} className="border-t border-slate-100 text-brand-ink">
                            <td className="px-3 py-2 font-mono font-semibold tracking-wide">{item.plate}</td>
                            <td className="px-3 py-2">{item.customerName}</td>
                            <td className="px-3 py-2">{formatShortDate(item.endsAt)}</td>
                            <td className="px-3 py-2">
                              <div className="flex justify-end gap-2">
                                <Button
                                  type="button"
                                  variant="secondary"
                                  className="h-7 px-2.5 text-[11px]"
                                  onClick={() => void notifyByPlate(item.id, item.plate)}
                                  disabled={Boolean(rowBusy[item.id])}
                                >
                                  {rowBusy[item.id] === "notify" ? "Enviando..." : "Notificar"}
                                </Button>
                                <Button
                                  type="button"
                                  className="h-7 px-2.5 text-[11px]"
                                  onClick={() => {
                                    setRenewModal({ subscriptionId: item.id, plate: item.plate });
                                    setRenewMethod("CASH");
                                    setRenewReference("");
                                  }}
                                  disabled={Boolean(rowBusy[item.id])}
                                >
                                  {rowBusy[item.id] === "renew" ? "Renovando..." : "Renovar"}
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </div>
            </li>

          </ul>
        </article>
        </section>
      </div>

      <Modal
        open={renewModal != null}
        title={
          renewModal ? `Renovar mensualidad · ${renewModal.plate}` : "Renovar mensualidad"
        }
        onClose={() => {
          if (!renewModal || rowBusy[renewModal.subscriptionId]) return;
          setRenewModal(null);
          setRenewReference("");
        }}
        maxWidthClassName="max-w-md"
        footer={
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              className="h-10"
              disabled={renewModal ? Boolean(rowBusy[renewModal.subscriptionId]) : false}
              onClick={() => {
                setRenewModal(null);
                setRenewReference("");
              }}
            >
              Cancelar
            </Button>
            <Button
              className="h-10"
              disabled={renewModal ? Boolean(rowBusy[renewModal.subscriptionId]) : true}
              onClick={() => {
                if (!renewModal) return;
                void renewByPlate(renewModal.subscriptionId, renewModal.plate, renewMethod, renewReference);
              }}
            >
              {renewModal && rowBusy[renewModal.subscriptionId] === "renew"
                ? "Renovando…"
                : "Confirmar renovación"}
            </Button>
          </div>
        }
      >
        <p className="mb-4 text-sm text-brand-inkMuted">
          Registra si el pago del mes fue en efectivo o por transferencia.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setRenewMethod("CASH")}
            className={cn(
              "flex h-14 items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-colors",
              renewMethod === "CASH"
                ? "border-cian-electrico bg-cian-electrico/10 text-brand-inkStrong ring-1 ring-cian-electrico/30"
                : "border-slate-200 bg-white text-brand-ink hover:border-slate-300",
            )}
          >
            <Banknote className="h-5 w-5" />
            Efectivo
          </button>
          <button
            type="button"
            onClick={() => setRenewMethod("TRANSFER")}
            className={cn(
              "flex h-14 items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-colors",
              renewMethod === "TRANSFER"
                ? "border-cian-electrico bg-cian-electrico/10 text-brand-inkStrong ring-1 ring-cian-electrico/30"
                : "border-slate-200 bg-white text-brand-ink hover:border-slate-300",
            )}
          >
            <Landmark className="h-5 w-5" />
            Transferencia
          </button>
        </div>
        {renewMethod === "TRANSFER" ? (
          <div className="mt-4">
            <label htmlFor="dash-renew-ref" className="mb-2 block text-sm font-medium text-brand-inkStrong">
              Nº de comprobante
            </label>
            <input
              id="dash-renew-ref"
              value={renewReference}
              onChange={(e) => setRenewReference(e.target.value)}
              placeholder="Ej. 00012345"
              className={renewInputClass}
            />
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
