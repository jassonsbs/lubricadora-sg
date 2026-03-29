import { notFound } from "next/navigation";

import { getCustomerForView } from "@/services/cliente.service";

import { ClienteVerView } from "./cliente-ver-view";

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  const c = await getCustomerForView(id);
  if (!c) {
    return { title: "Cliente no encontrado · Clientes · Lubricadora San Gabriel" };
  }
  const name = `${c.firstName} ${c.lastName}`.trim();
  return {
    title: `${name || "Cliente"} · Ver · Clientes · Lubricadora San Gabriel`,
    description: `Ficha: ${name} · ${c.idNumber}`,
  };
}

export default async function ClienteVerPage({ params }: PageProps) {
  const { id } = await params;
  const customer = await getCustomerForView(id);
  if (!customer) notFound();

  return <ClienteVerView customer={customer} />;
}
