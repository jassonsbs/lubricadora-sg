import {
  AlertTriangle,
  Award,
  Calendar,
  Clock,
  Gauge,
  Pause,
} from "lucide-react";
import Link from "next/link";

import { TURNOS_MODULE_PAUSED } from "@/config/feature-flags";

const kpisBase = [
  {
    label: "Vehículos en atención",
    value: "4",
    hint: "En pozos ahora",
    icon: Gauge,
    turnosRelated: true,
  },
  {
    label: "Turnos para hoy",
    value: "12",
    hint: "Agenda del día",
    icon: Calendar,
    turnosRelated: true,
  },
  {
    label: "Alertas de stock",
    value: "3",
    hint: "Bajo mínimo",
    icon: AlertTriangle,
    turnosRelated: false,
  },
  {
    label: "Puntos fidelidad emitidos",
    value: "1.2k",
    hint: "Este mes",
    icon: Award,
    turnosRelated: false,
  },
] as const;

const pozosEnAtencion = [
  { id: "1", nombre: "Pozo 1", placa: "ABC-1234", servicio: "Cambio de aceite", minutos: 23 },
  { id: "2", nombre: "Pozo 2", placa: "XYZ-9012", servicio: "Lavado + revisión", minutos: 8 },
  { id: "3", nombre: "Lavadero", placa: "MNO-5566", servicio: "Lavado express", minutos: 41 },
] as const;

const proximosTurnos = [
  { id: "1", hora: "14:30", placa: "GHI-7788", cliente: "María López", tipo: "Aceite" },
  { id: "2", hora: "15:00", placa: "JKL-3344", cliente: "Carlos Ruiz", tipo: "Lavado" },
  { id: "3", hora: "15:45", placa: "DEF-1122", cliente: "Ana Vera", tipo: "Aceite" },
  { id: "4", hora: "16:30", placa: "PQR-9900", cliente: "Luis Mora", tipo: "Mantenimiento" },
] as const;

function formatDuration(min: number) {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export default function DashboardPage() {
  const kpis = kpisBase.map((k) =>
    TURNOS_MODULE_PAUSED && k.turnosRelated
      ? { ...k, value: "—", hint: "Módulo en pausa" as string }
      : k,
  );

  return (
    <div className="mx-auto max-w-7xl px-6 py-12 md:px-10 md:py-14 lg:px-14 lg:py-16">
      <div className="mb-10 md:mb-14">
        <h1 className="text-2xl font-semibold tracking-tight text-brand-inkStrong md:text-3xl">
          Inicio
        </h1>
        <p className="mt-2 text-brand-inkMuted">
          Resumen del día · Lubricadora San Gabriel
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-8 xl:grid-cols-4">
        {kpis.map((k) => (
          <div
            key={k.label}
            className={`rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm lg:p-8 ${
              TURNOS_MODULE_PAUSED && k.turnosRelated ? "opacity-75" : ""
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[13px] font-medium text-brand-inkMuted">{k.label}</p>
                <p className="mt-3 text-3xl font-semibold tracking-tight text-brand-inkStrong lg:text-4xl">
                  {k.value}
                </p>
                <p className="mt-2 text-xs text-brand-inkSubtle">{k.hint}</p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-50 ring-1 ring-slate-200/80">
                <k.icon
                  className={`h-5 w-5 ${
                    TURNOS_MODULE_PAUSED && k.turnosRelated
                      ? "text-brand-inkFaint"
                      : "text-primary"
                  }`}
                  strokeWidth={1.75}
                />
              </span>
            </div>
          </div>
        ))}
      </div>

      {TURNOS_MODULE_PAUSED ? (
        <section
          id="pozos"
          className="mt-16 scroll-mt-28 rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-8 py-16 text-center lg:mt-20"
        >
          <div className="mx-auto flex max-w-md flex-col items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/80">
              <Pause className="h-7 w-7 text-brand-inkSubtle" strokeWidth={1.75} />
            </span>
            <h2 className="text-xl font-semibold tracking-tight text-brand-inkStrong lg:text-2xl">
              Pozos y turnos en pausa
            </h2>
            <p className="text-sm leading-relaxed text-brand-inkMuted">
              UI desactivada temporalmente. Modelos{" "}
              <code className="rounded bg-white px-1 py-0.5 text-xs ring-1 ring-slate-200/80">
                ServiceBay
              </code>{" "}
              y{" "}
              <code className="rounded bg-white px-1 py-0.5 text-xs ring-1 ring-slate-200/80">
                Appointment
              </code>{" "}
              listos en base de datos.
            </p>
            <p className="text-xs text-brand-inkSubtle">
              Reactiva en{" "}
              <code className="rounded bg-white px-1 font-mono text-[11px] ring-1 ring-slate-200/80">
                src/config/feature-flags.ts
              </code>
            </p>
          </div>
        </section>
      ) : (
        <>
          <div className="mt-16 grid grid-cols-1 gap-12 lg:mt-20 lg:grid-cols-3 lg:gap-14">
            <div className="lg:col-span-2">
              <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
                <div>
                  <h2
                    id="pozos"
                    className="scroll-mt-28 text-xl font-semibold tracking-tight text-brand-inkStrong lg:text-2xl"
                  >
                    Pozos en atención
                  </h2>
                  <p className="mt-2 text-sm text-brand-inkMuted lg:text-[15px]">
                    Estado en tiempo real de rampas y lavadero
                  </p>
                </div>
                <Link
                  href="/turnos"
                  className="inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
                >
                  Asignar turno
                </Link>
              </div>
              <div className="grid gap-6 sm:grid-cols-2 sm:gap-8 xl:grid-cols-3">
                {pozosEnAtencion.map((p) => (
                  <article
                    key={p.id}
                    className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm transition-shadow hover:shadow-md lg:p-7"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-brand-inkStrong">{p.nombre}</span>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-brand-inkStrong">
                        <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                        Activo
                      </span>
                    </div>
                    <p className="mt-5 font-mono text-xl font-semibold tracking-wider text-brand-inkStrong">
                      {p.placa}
                    </p>
                    <p className="mt-2 text-sm text-brand-ink">{p.servicio}</p>
                    <div className="mt-6 flex items-center gap-2 border-t border-slate-100 pt-5 text-sm text-brand-inkMuted">
                      <Clock className="h-4 w-4 text-brand-inkSubtle" strokeWidth={1.75} />
                      <span>Tiempo transcurrido</span>
                      <span className="ml-auto font-medium tabular-nums text-brand-inkStrong">
                        {formatDuration(p.minutos)}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <aside className="lg:col-span-1">
              <div className="sticky top-28">
                <h2
                  id="turnos"
                  className="scroll-mt-28 text-xl font-semibold tracking-tight text-brand-inkStrong lg:text-2xl"
                >
                  Próximos turnos
                </h2>
                <p className="mt-2 text-sm text-brand-inkMuted">Ordenados por hora</p>
                <ul className="mt-6 space-y-3">
                  {proximosTurnos.map((t) => (
                    <li
                      key={t.id}
                      className="rounded-2xl border border-slate-200/90 bg-slate-50/50 p-5 transition-colors hover:bg-slate-50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold tabular-nums text-primary">
                          {t.hora}
                        </span>
                        <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-brand-inkMuted ring-1 ring-slate-200/80">
                          {t.tipo}
                        </span>
                      </div>
                      <p className="mt-3 font-mono text-sm font-semibold text-brand-inkStrong">{t.placa}</p>
                      <p className="mt-1 text-xs text-brand-inkMuted">{t.cliente}</p>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/turnos"
                  className="mt-6 flex w-full items-center justify-center rounded-xl border border-slate-200/90 bg-white py-3 text-sm font-medium text-brand-ink shadow-sm transition-colors hover:border-slate-300"
                >
                  Ver agenda completa
                </Link>
              </div>
            </aside>
          </div>
        </>
      )}

      <section className="mt-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 lg:mt-24">
        <Link
          href="/clientes"
          className="rounded-2xl border border-slate-200/90 bg-slate-50/40 px-6 py-8 text-center text-sm font-medium text-brand-ink transition-colors hover:border-slate-300 hover:bg-slate-50"
        >
          CRM · Clientes y placas
        </Link>
        <Link
          href="/inventario"
          className="rounded-2xl border border-slate-200/90 bg-slate-50/40 px-6 py-8 text-center text-sm font-medium text-brand-ink transition-colors hover:border-slate-300 hover:bg-slate-50"
        >
          Inventario y cruce de filtros
        </Link>
        <Link
          href="/vehiculos"
          className="rounded-2xl border border-slate-200/90 bg-slate-50/40 px-6 py-8 text-center text-sm font-medium text-brand-ink transition-colors hover:border-slate-300 hover:bg-slate-50"
        >
          Vehículos registrados
        </Link>
        <Link
          href="/taller"
          className="rounded-2xl border border-slate-200/90 bg-slate-50/40 px-6 py-8 text-center text-sm font-medium text-brand-ink transition-colors hover:border-slate-300 hover:bg-slate-50"
        >
          Órdenes y checklist
        </Link>
        <Link
          href="/configuracion"
          className="rounded-2xl border border-slate-200/90 bg-slate-50/40 px-6 py-8 text-center text-sm font-medium text-brand-ink transition-colors hover:border-slate-300 hover:bg-slate-50"
        >
          Configuración e integraciones
        </Link>
      </section>
    </div>
  );
}
