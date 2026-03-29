import { ArrowLeft, UserPlus } from "lucide-react";
import Link from "next/link";

import { ClienteAltaForm } from "../cliente-alta-form";

export const metadata = {
  title: "Añadir cliente · Clientes · Lubricadora San Gabriel",
};

export default function ClienteAltaPage() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-10 md:px-10 md:py-14 lg:px-14">
      <Link
        href="/clientes"
        className="mb-8 inline-flex items-center gap-2 rounded-lg py-1 pl-0 pr-2 text-sm font-medium text-brand-ink transition-colors hover:bg-slate-100/90 hover:text-brand-inkStrong"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden />
        Volver a clientes
      </Link>

      <div className="mb-8 flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-50 ring-1 ring-slate-200/80 shadow-sm">
          <UserPlus className="h-6 w-6 text-primary" strokeWidth={1.75} />
        </span>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-brand-inkStrong md:text-3xl">
            Añadir cliente
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-brand-inkMuted md:text-base">
            Completa los datos obligatorios. Tras guardar se abrirá la ficha del nuevo cliente.
          </p>
        </div>
      </div>

      <div className="rounded-[16px] border border-[#F1F5F9] bg-white p-6 shadow-sm md:p-8">
        <ClienteAltaForm />
      </div>
    </div>
  );
}
