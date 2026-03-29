import { ArrowLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ClienteEditForm } from "../../cliente-edit-form";
import { getCustomerForView } from "@/services/cliente.service";

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  const c = await getCustomerForView(id);
  if (!c) {
    return { title: "Cliente no encontrado · Clientes · Lubricadora San Gabriel" };
  }
  const name = `${c.firstName} ${c.lastName}`.trim();
  return {
    title: `Editar · ${name || "Cliente"} · Clientes · Lubricadora San Gabriel`,
  };
}

export default async function ClienteEditarPage({ params }: PageProps) {
  const { id } = await params;
  const customer = await getCustomerForView(id);
  if (!customer) notFound();

  const fullName = `${customer.firstName} ${customer.lastName}`.trim();
  const birthday =
    customer.birthday != null ? customer.birthday.toISOString().slice(0, 10) : "";

  return (
    <div className="mx-auto max-w-7xl px-6 py-10 md:px-10 md:py-14 lg:px-14">
      <Link
        href={`/clientes/${customer.id}`}
        className="mb-8 inline-flex items-center gap-2 rounded-lg py-1 pl-0 pr-2 text-sm font-medium text-brand-ink transition-colors hover:bg-slate-100/90 hover:text-brand-inkStrong"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden />
        Volver a la ficha
      </Link>

      <div className="mb-8 flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-50 ring-1 ring-slate-200/80 shadow-sm">
          <Pencil className="h-6 w-6 text-primary" strokeWidth={1.75} />
        </span>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-brand-inkStrong md:text-3xl">
            Editar cliente
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-brand-inkMuted md:text-base">
            {fullName || "Cliente"} · <span className="tabular-nums">{customer.idNumber}</span>
          </p>
          <p className="mt-2 max-w-2xl text-sm text-brand-inkMuted md:text-base">
            Actualiza los datos y pulsa <span className="font-medium text-brand-inkStrong">Guardar cambios</span>{" "}
            para aplicarlos en la ficha y en el listado.
          </p>
        </div>
      </div>

      <div className="rounded-[16px] border border-[#F1F5F9] bg-white p-6 shadow-sm md:p-8">
        <ClienteEditForm
          customerId={customer.id}
          initial={{
            idKind: customer.idKind,
            idNumber: customer.idNumber,
            firstName: customer.firstName,
            lastName: customer.lastName,
            phone: customer.phone,
            email: customer.email ?? "",
            city: customer.city ?? "",
            address: customer.address ?? "",
            customerType: customer.customerType,
            birthday,
          }}
        />
      </div>
    </div>
  );
}
