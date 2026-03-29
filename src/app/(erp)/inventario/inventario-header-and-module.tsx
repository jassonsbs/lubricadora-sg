"use client";

import { Package, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { InventarioTable } from "./inventario-table";
import { useRouter } from "next/navigation";

export function InventarioHeaderAndModule() {
  const router = useRouter();

  return (
    <div className="space-y-6">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-50 ring-1 ring-slate-200/80 shadow-sm">
            <Package className="h-6 w-6 text-primary" strokeWidth={1.75} />
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl">
              Inventario
            </h1>
            <p className="mt-2 max-w-2xl text-slate-500">
              Productos del catálogo: búsqueda global, filtro por tipo y categoría, paginación.
            </p>
          </div>
        </div>

        <div>
          <Button
            variant="primary"
            onClick={() => {
              // Navegamos a la pantalla de alta para evitar el flujo en modal.
              router.push("/inventario/anadir-producto");
            }}
            className="erp-inventario-add-product h-10 rounded-xl bg-brand-cyan px-4 py-0 text-brand-ink shadow-[0_0_24px_rgba(0,229,255,0.35)]"
          >
            <Plus className="mr-2 h-4 w-4" strokeWidth={3} aria-hidden />
            Añadir producto
          </Button>
        </div>
      </div>
      <InventarioTable />
    </div>
  );
}

