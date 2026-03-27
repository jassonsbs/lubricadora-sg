import { Package } from "lucide-react";

import { InventarioProductForm } from "../inventario-product-form";

export const metadata = {
  title: "Añadir producto · Inventario · Lubricadora San Gabriel",
};

export default function AnadirProductoPage() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-10 md:px-10 md:py-14">
      <div className="mb-8 flex items-end">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-50 ring-1 ring-slate-200/80 shadow-sm">
            <Package className="h-6 w-6 text-primary" strokeWidth={1.75} />
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-brand-inkStrong md:text-3xl">
              Añadir producto
            </h1>
            <p className="mt-2 max-w-2xl text-brand-inkMuted">
              Ingresa los datos del producto para agregarlos al catálogo.
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-3xl">
        <InventarioProductForm variant="modal" />
      </div>
    </div>
  );
}

