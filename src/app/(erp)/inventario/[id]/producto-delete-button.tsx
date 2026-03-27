"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { deleteProductByRouteId } from "@/services/inventario.service";

export function ProductoDeleteButton({ productId }: { productId: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleClick() {
    if (
      !confirm(
        "¿Eliminar este producto del catálogo? Esta acción no se puede deshacer.",
      )
    ) {
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await deleteProductByRouteId(String(productId));
      if (res.ok) {
        router.push("/inventario");
        router.refresh();
        return;
      }
      setError(res.error);
    });
  }

  return (
    <div className="flex w-full flex-col items-stretch gap-1 sm:w-auto sm:items-end">
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        className="inline-flex h-10 w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200/90 bg-white px-4 text-sm font-semibold text-rose-700 shadow-sm transition-colors hover:border-slate-300 disabled:opacity-50 sm:w-auto"
      >
        <Trash2 className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden />
        {pending ? "Eliminando…" : "Eliminar"}
      </button>
      {error ? (
        <p className="max-w-[280px] text-right text-xs text-rose-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
