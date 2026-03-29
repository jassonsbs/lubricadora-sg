"use client";

import { Package } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { updateProductStockByRouteId } from "@/services/inventario.service";

const inputClassName =
  "h-11 w-full rounded-xl border border-slate-200/90 bg-slate-50/80 px-3 text-sm text-brand-inkStrong tabular-nums placeholder:text-brand-inkSubtle outline-none focus:border-slate-300 focus:bg-white focus:ring-2 focus:ring-primary/20";

type Props = {
  open: boolean;
  onClose: () => void;
  productId: number;
  productName: string;
  currentStock: number;
  minStock: number;
  onSaved?: () => void;
};

export function AjusteStockProductModal({
  open,
  onClose,
  productId,
  productName,
  currentStock,
  minStock,
  onSaved,
}: Props) {
  const [value, setValue] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setValue(String(Number.isFinite(currentStock) ? currentStock : 0));
  }, [open, currentStock]);

  function close() {
    if (pending) return;
    onClose();
  }

  const trimmed = value.trim().replace(",", ".");
  const stockNum = trimmed === "" || trimmed === "-" ? NaN : Number(trimmed);
  const valid = Number.isFinite(stockNum) && stockNum >= 0;

  async function save() {
    setError(null);
    setPending(true);
    try {
      const res = await updateProductStockByRouteId(String(productId), value);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onClose();
      onSaved?.();
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title="Ajuste de stock"
      variant="confirm"
      maxWidthClassName="max-w-[26rem]"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
          <Button
            variant="secondary"
            className="h-9 w-full border-slate-300/90 bg-white text-sm font-medium text-brand-inkStrong shadow-none hover:border-slate-400/90 hover:bg-slate-100/80 sm:h-9 sm:w-auto"
            onClick={close}
            disabled={pending}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            className="h-9 w-full min-w-[7.5rem] px-5 shadow-sm sm:w-auto"
            disabled={pending || !valid}
            onClick={() => void save()}
          >
            {pending ? "Guardando…" : "Guardar"}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-sm">
        <div className="flex items-start gap-3 rounded-xl border border-[#F1F5F9] bg-slate-50/60 px-3 py-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white shadow-sm ring-1 ring-slate-200/80">
            <Package className="h-4 w-4 text-primary" strokeWidth={1.75} aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-[13px] font-medium uppercase tracking-wide text-brand-inkSubtle">Producto</p>
            <p className="mt-0.5 font-semibold leading-snug text-brand-inkStrong">{productName}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-1 text-[13px] text-brand-inkMuted">
          <span>
            Stock actual:{" "}
            <span className="font-semibold tabular-nums text-brand-inkStrong">{currentStock}</span>
          </span>
          {minStock > 0 ? (
            <span>
              Stock mínimo:{" "}
              <span className="font-semibold tabular-nums text-brand-inkStrong">{minStock}</span>
            </span>
          ) : null}
        </div>

        <div>
          <label htmlFor="ajuste-stock-cantidad" className="block text-sm font-medium text-brand-ink">
            Nueva cantidad en stock <span className="ml-1 text-red-500" aria-hidden>*</span>
          </label>
          <p className="mt-1 text-[13px] text-brand-inkMuted">Número entero mayor o igual a 0 (se redondea hacia abajo).</p>
          <input
            id="ajuste-stock-cantidad"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            className={`${inputClassName} mt-2`}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-invalid={Boolean(error)}
            disabled={pending}
          />
        </div>

        {error ? (
          <p className="text-sm text-rose-600" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
