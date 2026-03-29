import { IdKind } from "@prisma/client";
import { ArrowLeft, Car, Gauge, MapPin, User, Wrench } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { yearRangeLabel } from "@/lib/car-model-years";
import type { VehicleViewDetail } from "@/services/vehiculo.service";

function idKindLabel(k: IdKind): string {
  if (k === "Cedula") return "Cédula";
  if (k === "Ruc") return "RUC";
  return k;
}

const dateMedium = new Intl.DateTimeFormat("es-EC", { dateStyle: "medium" });

const card = "rounded-[16px] border border-[#F1F5F9] bg-white p-6 shadow-sm";

function DlField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-[13px] font-medium leading-tight text-brand-inkMuted">{label}</dt>
      <dd className="mt-0.5 text-sm text-brand-inkStrong">{children}</dd>
    </div>
  );
}

export function VehiculoVerView({ vehicle }: { vehicle: VehicleViewDetail }) {
  const customerName = `${vehicle.customer.firstName} ${vehicle.customer.lastName}`.trim();
  const mm = vehicle.modelMaster;
  const catalogYears = yearRangeLabel(mm.yearStart, mm.yearEnd);

  return (
    <div className="mx-auto max-w-7xl px-6 py-10 md:px-10 md:py-14 lg:px-14">
      <Link
        href="/vehiculos"
        className="mb-8 inline-flex items-center gap-2 rounded-lg py-1 pl-0 pr-2 text-sm font-medium text-brand-ink transition-colors hover:bg-slate-100/90 hover:text-brand-inkStrong"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden />
        Volver a vehículos
      </Link>

      <header className="mb-6 flex flex-col gap-4 pb-5 md:flex-row md:items-start md:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-slate-50 ring-1 ring-slate-200/80 shadow-sm">
            <Car className="h-7 w-7 text-primary" strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight text-brand-inkStrong md:text-3xl">
              <span className="tabular-nums">{vehicle.plate}</span>
            </h1>
            <p className="mt-2 text-sm text-brand-inkMuted">
              {mm.brandName} {mm.model}
              {mm.displacementCc != null ? ` · ${mm.displacementCc} cc` : null}
              {vehicle.year != null ? ` · ${vehicle.year}` : null}
            </p>
            {vehicle.alias ? (
              <p className="mt-1 text-sm font-medium text-brand-inkStrong">“{vehicle.alias}”</p>
            ) : null}
          </div>
        </div>
        {vehicle.isTaxi ? (
          <span className="inline-flex w-fit rounded-lg bg-amber-100/90 px-3 py-1 text-xs font-semibold text-amber-900">
            Taxi
          </span>
        ) : null}
      </header>

      <div className="space-y-4">
        <div className={card}>
          <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-brand-inkStrong">
            <User className="h-4 w-4 text-brand-inkMuted" strokeWidth={1.75} aria-hidden />
            Propietario
          </h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            <DlField label="Cliente">
              <Link
                href={`/clientes/${vehicle.customer.id}`}
                className="font-medium text-primary underline-offset-2 hover:underline"
              >
                {customerName || "—"}
              </Link>
            </DlField>
            <DlField label="Documento">
              <span className="tabular-nums">
                {idKindLabel(vehicle.customer.idKind)} · {vehicle.customer.idNumber}
              </span>
            </DlField>
            <DlField label="Teléfono">
              <span className="tabular-nums">{vehicle.customer.phone}</span>
            </DlField>
          </dl>
        </div>

        <div className={card}>
          <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-brand-inkStrong">
            <Car className="h-4 w-4 text-brand-inkMuted" strokeWidth={1.75} aria-hidden />
            Datos del vehículo
          </h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            <DlField label="Placa">
              <span className="font-mono font-semibold tabular-nums">{vehicle.plate}</span>
            </DlField>
            <DlField label="Color">{vehicle.color ?? "—"}</DlField>
            <DlField label="Año modelo">{vehicle.year ?? "—"}</DlField>
            <DlField label="Chasis">{vehicle.chassisNumber ?? "—"}</DlField>
            <DlField label="Marca / modelo">
              {mm.brandName} {mm.model}
            </DlField>
            <DlField label="Motor">
              {mm.engineCode ?? "—"}
              {catalogYears !== "—" ? ` · Años catálogo ${catalogYears}` : null}
            </DlField>
            <DlField label="Referencia filtro aceite">{mm.oilFilterOemReference ?? "—"}</DlField>
            <DlField label="Viscosidad recomendada">{mm.viscosityCode}</DlField>
            <DlField label="Líquido de frenos">{mm.brakeFluidCode ?? "—"}</DlField>
            <DlField label="Bujía (ref.)">{mm.sparkPlugReference ?? "—"}</DlField>
            <DlField label="Grupo batería">{mm.batteryGroupSize ?? "—"}</DlField>
          </dl>
        </div>

        <div className={card}>
          <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-brand-inkStrong">
            <Gauge className="h-4 w-4 text-brand-inkMuted" strokeWidth={1.75} aria-hidden />
            Uso y mantenimiento
          </h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            <DlField label="Kilometraje actual">
              {vehicle.currentMileage != null
                ? `${vehicle.currentMileage.toLocaleString("es-EC")} km`
                : "—"}
            </DlField>
            <DlField label="Km promedio / día">
              {vehicle.avgDailyKm != null
                ? `${vehicle.avgDailyKm.toLocaleString("es-EC", { maximumFractionDigits: 1 })} km`
                : "—"}
            </DlField>
            <DlField label="Último servicio (fecha)">
              {vehicle.lastServiceDate ? dateMedium.format(vehicle.lastServiceDate) : "—"}
            </DlField>
            <DlField label="Registrado en sistema">
              <span className="tabular-nums">{dateMedium.format(vehicle.createdAt)}</span>
            </DlField>
          </dl>
        </div>

        <div className={`${card} border-dashed`}>
          <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-brand-inkStrong">
            <Wrench className="h-4 w-4 text-brand-inkMuted" strokeWidth={1.75} aria-hidden />
            Órdenes de taller
          </h2>
          <p className="flex items-start gap-2 text-sm text-brand-inkMuted">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-inkSubtle" strokeWidth={1.75} aria-hidden />
            El historial de órdenes enlazado a esta placa se integrará con el módulo de taller.
          </p>
        </div>
      </div>
    </div>
  );
}
