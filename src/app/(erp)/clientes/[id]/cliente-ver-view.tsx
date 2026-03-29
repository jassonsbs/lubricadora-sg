import { IdKind } from "@prisma/client";
import { ArrowLeft, Car, Mail, MapPin, Pencil, Phone, User, Users } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { ClienteDeleteButton } from "./cliente-delete-button";
import type { CustomerViewDetail } from "@/services/cliente.service";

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

export function ClienteVerView({ customer }: { customer: CustomerViewDetail }) {
  const fullName = `${customer.firstName} ${customer.lastName}`.trim();

  return (
    <div className="mx-auto max-w-7xl px-6 py-10 md:px-10 md:py-14 lg:px-14">
      <Link
        href="/clientes"
        className="mb-8 inline-flex items-center gap-2 rounded-lg py-1 pl-0 pr-2 text-sm font-medium text-brand-ink transition-colors hover:bg-slate-100/90 hover:text-brand-inkStrong"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden />
        Volver a clientes
      </Link>

      <header className="mb-6 flex flex-col gap-4 pb-5 md:flex-row md:items-start md:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-slate-50 ring-1 ring-slate-200/80 shadow-sm">
            <Users className="h-7 w-7 text-primary" strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight text-brand-inkStrong md:text-3xl">
              {fullName || "Sin nombre"}
            </h1>
            <p className="mt-2 text-sm text-brand-inkMuted">
              {idKindLabel(customer.idKind)} · <span className="tabular-nums">{customer.idNumber}</span>
            </p>
          </div>
        </div>
        <div className="flex w-full shrink-0 flex-col sm:w-auto md:items-end">
          <div className="mt-2 flex w-full flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:justify-end md:self-end">
            <Link
              href={`/clientes/${customer.id}/editar?from=view`}
              className="inline-flex h-10 w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200/90 bg-white px-4 text-sm font-semibold text-brand-ink shadow-sm transition-colors hover:border-slate-300 hover:bg-slate-50 active:bg-slate-100/80 sm:w-auto sm:min-w-[160px]"
            >
              <Pencil className="h-4 w-4 shrink-0 text-brand-inkMuted" strokeWidth={1.75} aria-hidden />
              Editar cliente
            </Link>
            <ClienteDeleteButton customerId={customer.id} customerName={fullName || undefined} />
          </div>
        </div>
      </header>

      <div className="space-y-4">
      <div className={card}>
        <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-brand-inkStrong">
          <User className="h-4 w-4 text-brand-inkMuted" strokeWidth={1.75} aria-hidden />
          Datos de contacto
        </h2>
        <dl className="grid gap-4 sm:grid-cols-2">
          <DlField label="Teléfono">
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Phone className="h-3.5 w-3.5 shrink-0 text-brand-inkSubtle" strokeWidth={1.75} aria-hidden />
              {customer.phone}
            </span>
          </DlField>
          <DlField label="Correo">
            {customer.email ? (
              <span className="inline-flex items-center gap-1.5 break-all">
                <Mail className="h-3.5 w-3.5 shrink-0 text-brand-inkSubtle" strokeWidth={1.75} aria-hidden />
                {customer.email}
              </span>
            ) : (
              "—"
            )}
          </DlField>
          <DlField label="Tipo de cliente">{customer.customerType}</DlField>
          <DlField label="Fecha de nacimiento">
            {customer.birthday ? dateMedium.format(customer.birthday) : "—"}
          </DlField>
          <DlField label="Dirección">
            {customer.address ? (
              <span className="inline-flex items-start gap-1.5">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-inkSubtle" strokeWidth={1.75} aria-hidden />
                {customer.address}
              </span>
            ) : (
              "—"
            )}
          </DlField>
          <DlField label="Ciudad">{customer.city ?? "—"}</DlField>
          <DlField label="Alta en sistema">
            <span className="tabular-nums">{dateMedium.format(customer.createdAt)}</span>
          </DlField>
        </dl>
      </div>

      <section className={card} aria-labelledby="vehiculos-heading">
        <h2
          id="vehiculos-heading"
          className="mb-4 flex items-center gap-2 text-sm font-semibold text-brand-inkStrong"
        >
          <Car className="h-4 w-4 text-brand-inkMuted" strokeWidth={1.75} aria-hidden />
          Vehículos
        </h2>
        {customer.vehicles.length ? (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-slate-50">
                <tr className="text-left text-brand-inkMuted">
                  <th className="px-4 py-3 font-medium">Placa</th>
                  <th className="px-4 py-3 font-medium">Alias</th>
                  <th className="px-4 py-3 font-medium">Modelo</th>
                  <th className="px-4 py-3 font-medium">Año</th>
                  <th className="px-4 py-3 font-medium">Color</th>
                </tr>
              </thead>
              <tbody>
                {customer.vehicles.map((v) => (
                  <tr key={v.id} className="border-t border-slate-200/70">
                    <td className="px-4 py-3 font-mono font-semibold tabular-nums text-brand-inkStrong">
                      {v.plate}
                    </td>
                    <td className="px-4 py-3 text-brand-inkStrong">{v.alias ?? "—"}</td>
                    <td className="px-4 py-3 text-brand-inkStrong">{v.modelLabel}</td>
                    <td className="px-4 py-3 text-brand-inkStrong">{v.year ?? "—"}</td>
                    <td className="px-4 py-3 text-brand-inkStrong">{v.color ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/80 px-4 py-8 text-center">
            <p className="text-sm font-medium text-brand-inkStrong">Sin vehículos registrados</p>
            <p className="mt-2 text-sm text-brand-inkMuted">
              Este cliente todavía no tiene vehículos asociados.
            </p>
          </div>
        )}
      </section>
      </div>
    </div>
  );
}
