"use client";

import { BadgePercent } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { VAT_RATE } from "@/lib/vat";
import { updateProductPriceExcludingTaxByRouteId } from "@/services/inventario.service";

const inputClassName =
  "h-11 w-full rounded-xl border border-slate-200/90 bg-slate-50/80 px-3 text-sm text-brand-inkStrong tabular-nums placeholder:text-brand-inkSubtle outline-none focus:border-slate-300 focus:bg-white focus:ring-2 focus:ring-primary/20";

function parseDecimalInput(s: string): number {
  const n = Number(s.replace(",", ".").trim());
  return n;
}

type Props = {
  open: boolean;
  onClose: () => void;
  productId: number;
  productName: string;
  priceExcludingTax: number;
  onSaved?: () => void;
};

export function CambiarPvpProductModal({
  open,
  onClose,
  productId,
  productName,
  priceExcludingTax,
  onSaved,
}: Props) {
  const [value, setValue] = useState("");
  const [pvpValue, setPvpValue] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    const sin = Number.isFinite(priceExcludingTax) ? priceExcludingTax : 0;
    const sinStr = Number.isFinite(priceExcludingTax) ? sin.toFixed(2) : "";
    setValue(sinStr);
    setPvpValue(Number.isFinite(priceExcludingTax) ? (sin * (1 + VAT_RATE)).toFixed(2) : "");
  }, [open, priceExcludingTax]);

  function close() {
    if (pending) return;
    onClose();
  }

  const normalized = value.replace(",", ".").trim();
  const priceNum = normalized === "" ? NaN : Number(normalized);

  function onChangeSinIva(next: string) {
    setValue(next);
    if (next.trim() === "") {
      setPvpValue("");
      return;
    }
    const n = parseDecimalInput(next);
    if (Number.isFinite(n) && n >= 0) {
      setPvpValue((n * (1 + VAT_RATE)).toFixed(2));
    }
  }

  function onChangePvpConIva(next: string) {
    setPvpValue(next);
    if (next.trim() === "") {
      setValue("");
      return;
    }
    const n = parseDecimalInput(next);
    if (Number.isFinite(n) && n >= 0) {
      setValue((n / (1 + VAT_RATE)).toFixed(2));
    }
  }

  function blurSinIva() {
    if (value.trim() === "") return;
    const n = parseDecimalInput(value);
    if (!Number.isFinite(n) || n < 0) return;
    const rounded = Number(n.toFixed(2));
    setValue(rounded.toFixed(2));
    setPvpValue((rounded * (1 + VAT_RATE)).toFixed(2));
  }

  function blurPvpConIva() {
    if (pvpValue.trim() === "") return;
    const n = parseDecimalInput(pvpValue);
    if (!Number.isFinite(n) || n < 0) return;
    const rounded = Number(n.toFixed(2));
    setPvpValue(rounded.toFixed(2));
    setValue((rounded / (1 + VAT_RATE)).toFixed(2));
  }

  async function save() {
    setError(null);
    setPending(true);
    try {
      const sinForSave =
        Number.isFinite(priceNum) && priceNum >= 0 ? priceNum.toFixed(2) : value;
      const res = await updateProductPriceExcludingTaxByRouteId(String(productId), sinForSave);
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

  const vatPct = Math.round(VAT_RATE * 100);

  return (
    <Modal
      open={open}
      onClose={close}
      title="Cambiar PVP"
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
            disabled={pending || !Number.isFinite(priceNum) || priceNum < 0}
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
            <BadgePercent className="h-4 w-4 text-primary" strokeWidth={1.75} aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-[13px] font-medium uppercase tracking-wide text-brand-inkSubtle">Producto</p>
            <p className="mt-0.5 font-semibold leading-snug text-brand-inkStrong">{productName}</p>
          </div>
        </div>

        <div>
          <label htmlFor="cambiar-pvp-sin-iva" className="block text-sm font-medium text-brand-ink">
            Precio sin IVA (USD) <span className="ml-1 text-red-500" aria-hidden>*</span>
          </label>
          <input
            id="cambiar-pvp-sin-iva"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            className={`${inputClassName} mt-2`}
            value={value}
            onChange={(e) => onChangeSinIva(e.target.value)}
            onBlur={blurSinIva}
            aria-invalid={Boolean(error)}
            disabled={pending}
          />
        </div>

        <div>
          <label htmlFor="cambiar-pvp-con-iva" className="block text-sm font-medium text-brand-ink">
            PVP con IVA (USD, {vatPct}%) <span className="ml-1 text-red-500" aria-hidden>*</span>
          </label>
          <input
            id="cambiar-pvp-con-iva"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            className={`${inputClassName} mt-2`}
            value={pvpValue}
            onChange={(e) => onChangePvpConIva(e.target.value)}
            onBlur={blurPvpConIva}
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
