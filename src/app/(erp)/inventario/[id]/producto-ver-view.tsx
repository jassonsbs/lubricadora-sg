import {
  ArrowLeft,
  BadgePercent,
  CalendarClock,
  ClipboardList,
  Hash,
  Layers,
  MapPin,
  Package,
  Pencil,
  Tag,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { ProductoDeleteButton } from "./producto-delete-button";
import { getStockBadge, StockBadgeSpan } from "@/lib/inventario-stock-badge";
import { getCharacteristicRows } from "@/lib/product-attributes-display";
import type { ProductViewDetail } from "@/services/inventario.service";

const money = new Intl.NumberFormat("es-EC", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
});

const dateTime = new Intl.DateTimeFormat("es-EC", {
  dateStyle: "medium",
  timeStyle: "short",
});

const card =
  "rounded-[16px] border border-[#F1F5F9] bg-white p-6 shadow-sm";

function DlField({
  label,
  children,
  mono,
}: {
  label: string;
  children: ReactNode;
  mono?: boolean;
}) {
  return (
    <div>
      <dt className="text-[13px] font-medium leading-tight text-brand-inkMuted">{label}</dt>
      <dd
        className={`mt-0.5 text-sm text-brand-inkStrong ${mono ? "font-mono tabular-nums text-[13px]" : ""}`}
      >
        {children}
      </dd>
    </div>
  );
}

export function ProductoVerView({ product }: { product: ProductViewDetail }) {
  const badge = getStockBadge(product.stock, product.isActive, product.minStock);
  const pctIva = `${Math.round(product.taxRate * 100)}%`;
  const characteristicRows = getCharacteristicRows(product.attributes);

  return (
    <div className="mx-auto max-w-7xl px-6 py-10 md:px-10 md:py-14 lg:px-14">
      <Link
        href="/inventario"
        className="mb-8 inline-flex items-center gap-2 rounded-lg py-1 pl-0 pr-2 text-sm font-medium text-brand-ink transition-colors hover:bg-slate-100/90 hover:text-brand-inkStrong"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden />
        Volver al inventario
      </Link>

      <header className="mb-5 flex flex-col gap-4 pb-5 md:flex-row md:items-start md:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-slate-50 ring-1 ring-slate-200/80 shadow-sm">
            <Package className="h-7 w-7 text-primary" strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <p className="text-[13px] font-medium uppercase tracking-wide text-brand-inkSubtle">
              Producto
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-brand-inkStrong md:text-3xl">
              {product.name}
            </h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-brand-inkMuted">
              <span className="inline-flex items-center gap-1">
                <Tag className="h-3.5 w-3.5 text-brand-inkSubtle" strokeWidth={1.75} aria-hidden />
                {product.category}
              </span>
              <span className="text-brand-inkFaint" aria-hidden>
                ·
              </span>
              <span>{product.typeName}</span>
              {product.isService ? (
                <>
                  <span className="text-brand-inkFaint" aria-hidden>
                    ·
                  </span>
                  <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[12px] font-semibold text-violet-800">
                    Servicio
                  </span>
                </>
              ) : null}
            </p>
          </div>
        </div>

        <div className="flex w-full shrink-0 flex-col sm:w-auto md:items-end">
          <StockBadgeSpan badge={badge} className="w-fit px-3 py-1" />
          <p className="mt-4 text-[12px] text-brand-inkSubtle md:text-right">
            Actualizado {dateTime.format(product.updatedAt)}
          </p>
          <div className="mt-2 flex w-full flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:justify-end md:self-end">
            <Link
              href={`/inventario/${product.id}/editar`}
              className="inline-flex h-10 w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200/90 bg-white px-4 text-sm font-semibold text-brand-ink shadow-sm transition-colors hover:border-slate-300 hover:bg-slate-50 active:bg-slate-100/80 sm:w-auto sm:min-w-[160px]"
            >
              <Pencil className="h-4 w-4 shrink-0 text-brand-inkMuted" strokeWidth={1.75} aria-hidden />
              Editar producto
            </Link>
            <ProductoDeleteButton productId={product.id} productName={product.name} />
          </div>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <section className={card} aria-labelledby="ident-heading">
            <div className="mb-5 flex items-center gap-2">
              <Hash className="h-5 w-5 text-brand-inkSubtle" strokeWidth={1.75} aria-hidden />
              <h2 id="ident-heading" className="text-base font-semibold text-brand-inkStrong">
                Identificación
              </h2>
            </div>
            <dl className="grid grid-cols-1 gap-x-10 gap-y-4 sm:grid-cols-2">
              <DlField label="ID" mono>
                {product.id}
              </DlField>
              <DlField label="SKU" mono>
                {product.sku ?? "—"}
              </DlField>
              <DlField label="Código de barras" mono>
                {product.barcode ?? "—"}
              </DlField>
              <DlField label="Marca">{product.brand ?? "—"}</DlField>
              <DlField label="Referencia OEM" mono>
                {product.oemReference ?? "—"}
              </DlField>
            </dl>
          </section>

          <section className={card} aria-labelledby="stock-heading">
            <div className="mb-5 flex items-center gap-2">
              <Layers className="h-5 w-5 text-brand-inkSubtle" strokeWidth={1.75} aria-hidden />
              <h2 id="stock-heading" className="text-base font-semibold text-brand-inkStrong">
                Stock y ubicación
              </h2>
            </div>
            <dl className="grid grid-cols-1 gap-x-10 gap-y-4 sm:grid-cols-3">
              <DlField label="Stock actual" mono>
                <span className="text-lg font-semibold tabular-nums text-brand-inkStrong">
                  {product.stock}
                </span>
              </DlField>
              <DlField label="Stock mínimo" mono>
                {product.minStock}
              </DlField>
              <DlField label="Ubicación">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-inkSubtle" strokeWidth={1.75} />
                  {product.location ?? "—"}
                </span>
              </DlField>
            </dl>
          </section>

          {characteristicRows.length > 0 ? (
            <section className={card} aria-labelledby="car-heading">
              <div className="mb-5 flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-brand-inkSubtle" strokeWidth={1.75} aria-hidden />
                <h2 id="car-heading" className="text-base font-semibold text-brand-inkStrong">
                  Características
                </h2>
              </div>
              <p className="mb-4 text-[13px] text-brand-inkMuted">
                Según el tipo de producto en catálogo (solo lectura).
              </p>
              <dl className="grid grid-cols-1 gap-x-10 gap-y-4 sm:grid-cols-2">
                {characteristicRows.map((row, idx) => (
                  <DlField key={`${row.label}-${idx}`} label={row.label}>
                    {row.value}
                  </DlField>
                ))}
              </dl>
            </section>
          ) : null}
        </div>

        <div className="space-y-4">
          <section className={card} aria-labelledby="price-heading">
            <div className="mb-5 flex items-center gap-2">
              <BadgePercent className="h-5 w-5 text-brand-inkSubtle" strokeWidth={1.75} aria-hidden />
              <h2 id="price-heading" className="text-base font-semibold text-brand-inkStrong">
                Precios
              </h2>
            </div>
            <dl className="space-y-4">
              <div className="rounded-xl bg-slate-50/80 p-4 ring-1 ring-slate-100">
                <DlField label="PVP sin IVA" mono>
                  <span className="text-lg font-semibold text-brand-inkStrong">
                    {money.format(product.priceExcludingTax)}
                  </span>
                </DlField>
              </div>
              <DlField label="PVP con IVA" mono>
                {money.format(product.priceWithTaxIncluded)}
              </DlField>
              <p className="text-[12px] text-brand-inkMuted">Tasa aplicada: {pctIva}</p>
              <DlField label="Costo (referencia)" mono>
                {money.format(product.costPrice)}
              </DlField>
              <DlField label="Margen de ganancia" mono>
                {product.profitMarginPercent === null || product.profitMarginPercent === undefined
                  ? "—"
                  : `${product.profitMarginPercent.toFixed(2)}% sobre costo`}
              </DlField>
            </dl>
          </section>

          <section className={card} aria-labelledby="meta-heading">
            <div className="mb-5 flex items-center gap-2">
              <CalendarClock className="h-5 w-5 text-brand-inkSubtle" strokeWidth={1.75} aria-hidden />
              <h2 id="meta-heading" className="text-base font-semibold text-brand-inkStrong">
                Registro
              </h2>
            </div>
            <dl className="space-y-3">
              <DlField label="Creado">{dateTime.format(product.createdAt)}</DlField>
              <DlField label="Última actualización">
                {dateTime.format(product.updatedAt)}
              </DlField>
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
