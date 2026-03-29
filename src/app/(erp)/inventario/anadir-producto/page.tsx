import { ArrowLeft, Package } from "lucide-react";
import Link from "next/link";

import { InventarioProductForm } from "../inventario-product-form";
import { toDuplicateDraftInitial } from "@/lib/inventario-product-edit-initial";
import { getProductForView } from "@/services/inventario.service";

type PageProps = {
  searchParams: Promise<{ duplicarDe?: string }>;
};

export async function generateMetadata({ searchParams }: PageProps) {
  const { duplicarDe } = await searchParams;
  if (!duplicarDe) {
    return { title: "Añadir producto · Inventario · Lubricadora San Gabriel" };
  }
  const p = await getProductForView(duplicarDe);
  if (!p) {
    return { title: "Añadir producto · Inventario · Lubricadora San Gabriel" };
  }
  return {
    title: `Duplicar · ${p.name} · Inventario · Lubricadora San Gabriel`,
  };
}

export default async function AnadirProductoPage({ searchParams }: PageProps) {
  const { duplicarDe } = await searchParams;
  const sourceProduct = duplicarDe ? await getProductForView(duplicarDe) : null;
  const duplicateDraft = sourceProduct ? toDuplicateDraftInitial(sourceProduct) : null;
  const formKey = duplicateDraft && duplicarDe ? `dup-${duplicarDe}` : "new";

  return (
    <div className="mx-auto max-w-7xl px-6 py-10 md:px-10 md:py-14">
      <Link
        href="/inventario"
        className="mb-8 inline-flex items-center gap-2 rounded-lg py-1 pl-0 pr-2 text-sm font-medium text-brand-ink transition-colors hover:bg-slate-100/90 hover:text-brand-inkStrong"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden />
        Volver al inventario
      </Link>

      <div className="mb-8 flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-50 ring-1 ring-slate-200/80 shadow-sm">
          <Package className="h-6 w-6 text-primary" strokeWidth={1.75} />
        </span>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-brand-inkStrong md:text-3xl">
            {duplicateDraft ? "Duplicar producto" : "Añadir producto"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-brand-inkMuted md:text-base">
            {duplicateDraft ? (
              <>
                Los datos vienen del producto original. Ajusta lo que necesites y pulsa{" "}
                <span className="font-medium text-brand-inkStrong">Guardar producto</span> para crear la
                copia en el catálogo (hasta entonces no se guarda nada).
              </>
            ) : (
              "Ingresa los datos del producto para agregarlos al catálogo."
            )}
          </p>
        </div>
      </div>

      <div className="max-w-3xl">
        <InventarioProductForm key={formKey} variant="modal" prefillDuplicateDraft={duplicateDraft} />
      </div>
    </div>
  );
}
