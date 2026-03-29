"use client";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { InventarioTable } from "./inventario-table";
import { useRouter } from "next/navigation";

export function InventarioModule() {
  const router = useRouter();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-end">
        <Button
          variant="primary"
          onClick={() => {
            router.push("/inventario/anadir-producto");
          }}
          className="erp-inventario-add-product h-10 rounded-xl bg-brand-cyan px-4 py-0 text-brand-ink shadow-[0_0_24px_rgba(0,229,255,0.35)]"
        >
          <Plus className="mr-2 h-4 w-4" strokeWidth={3} aria-hidden />
          Añadir producto
        </Button>
      </div>

      <InventarioTable />
    </div>
  );
}

