import { ArrowLeft, Package } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { InventarioProductForm } from "../../inventario-product-form";
import { toProductEditFormInitial } from "@/lib/inventario-product-edit-initial";
import { getProductForView } from "@/services/inventario.service";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  const p = await getProductForView(id);
  if (!p) {
    return { title: "Producto no encontrado · Inventario · Lubricadora San Gabriel" };
  }
  return {
    title: `Editar · ${p.name} · Inventario · Lubricadora San Gabriel`,
    description: `Edición: ${p.name} · ${p.typeName}`,
  };
}

export default async function InventarioProductoEditarPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { from } = await searchParams;
  const product = await getProductForView(id);
  if (!product) notFound();

  const initial = toProductEditFormInitial(product);
  const volverHref = from === "list" ? "/inventario" : `/inventario/${id}`;

  return (
    <div className="mx-auto max-w-7xl px-6 py-10 md:px-10 md:py-14">
      <Link
        href={volverHref}
        className="mb-8 inline-flex items-center gap-2 rounded-lg py-1 pl-0 pr-2 text-sm font-medium text-brand-ink transition-colors hover:bg-slate-100/90 hover:text-brand-inkStrong"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden />
        {from === "list" ? "Volver al inventario" : "Volver a la ficha"}
      </Link>

      <div className="mb-8 flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-50 ring-1 ring-slate-200/80 shadow-sm">
          <Package className="h-6 w-6 text-primary" strokeWidth={1.75} />
        </span>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-brand-inkStrong md:text-3xl">
            Editar producto
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-brand-inkMuted md:text-base">
            Actualiza los datos del artículo en el catálogo. Rubro y tipo deben seguir la matriz del
            inventario.
          </p>
        </div>
      </div>

      <div className="max-w-3xl">
        <InventarioProductForm
          key={product.id}
          variant="modal"
          initialProduct={initial}
          editReturnHref={volverHref}
        />
      </div>
    </div>
  );
}
