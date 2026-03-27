import { ArrowLeft, Package } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PRODUCT_TYPE_LABEL } from "@/lib/product-ui";
import { getProductForView } from "@/services/inventario.service";

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  const p = await getProductForView(id);
  if (!p) {
    return { title: "Producto no encontrado · Inventario · Lubricadora San Gabriel" };
  }
  return {
    title: `Editar · ${p.name} · Inventario · Lubricadora San Gabriel`,
    description: `Edición: ${p.name} · ${PRODUCT_TYPE_LABEL[p.type]}`,
  };
}

export default async function InventarioProductoEditarPage({ params }: PageProps) {
  const { id } = await params;
  const product = await getProductForView(id);
  if (!product) notFound();

  return (
    <div className="mx-auto max-w-7xl px-6 py-10 md:px-10 md:py-14 lg:px-14">
      <Link
        href={`/inventario/${id}`}
        className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-brand-ink transition-colors hover:text-brand-inkStrong"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden />
        Volver a la ficha
      </Link>

      <header className="mb-10 flex items-start gap-4 border-b border-[#F1F5F9] pb-10">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-slate-50 ring-1 ring-slate-200/80 shadow-sm">
          <Package className="h-7 w-7 text-primary" strokeWidth={1.75} />
        </span>
        <div>
          <p className="text-[13px] font-medium uppercase tracking-wide text-brand-inkSubtle">
            Editar producto
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-brand-inkStrong md:text-3xl">
            {product.name}
          </h1>
          <p className="mt-2 text-sm text-brand-inkMuted">
            {product.category} · {PRODUCT_TYPE_LABEL[product.type]}
          </p>
        </div>
      </header>

      <div className="rounded-[16px] border border-dashed border-slate-200 bg-slate-50/50 px-6 py-12 text-center">
        <p className="text-sm font-medium text-brand-ink">
          El formulario de edición se conectará aquí en un siguiente paso.
        </p>
        <p className="mt-2 text-sm text-brand-inkMuted">
          Por ahora puedes revisar la ficha o volver al inventario.
        </p>
      </div>
    </div>
  );
}
