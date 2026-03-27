import { Users } from "lucide-react";

import { ClientesTable } from "./clientes-table";

export const metadata = {
  title: "Clientes · Lubricadora San Gabriel",
};

/** Módulo 01 — `Customer`: tabla paginada, búsqueda y filtro por tipo de documento. */
export default function ClientesPage() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-10 md:px-10 md:py-14 lg:px-14">
      <div className="mb-8 flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-50 ring-1 ring-slate-200/80 shadow-sm">
          <Users className="h-6 w-6 text-primary" strokeWidth={1.75} />
        </span>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-brand-inkStrong md:text-3xl">
            Clientes
          </h1>
          <p className="mt-2 max-w-2xl text-brand-inkMuted">
            Base de clientes del esquema actual: búsqueda y filtro por cédula o RUC.
          </p>
        </div>
      </div>

      <ClientesTable />
    </div>
  );
}
