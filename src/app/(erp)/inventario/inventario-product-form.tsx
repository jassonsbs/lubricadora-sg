"use client";

import type { Dispatch, SetStateAction } from "react";
import { startTransition, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import type { ProductEditFormInitial } from "@/lib/inventario-product-edit-initial";
import {
  createProduct,
  listDistinctBrands,
  listProductCatalogForForm,
  updateProduct,
  type ProductCategoryFormOption,
} from "@/services/inventario.service";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { ComboboxSelect } from "@/components/ui/combobox-select";
import { SwitchField } from "@/components/ui/switch";
import { CATEGORY_LABEL_ES } from "@/lib/product-catalog-seed-data";

const inputClassName =
  "h-11 w-full rounded-xl border border-slate-200/90 bg-slate-50/80 px-3 text-sm text-brand-inkStrong placeholder:text-brand-inkSubtle outline-none focus:border-slate-300 focus:bg-white focus:ring-2 focus:ring-primary/20";
const TAX_RATE = 0.15;

/** Diferencia el tipo de artículo del rubro cuando el texto coincide (ej. «Eléctrico»). */
function labelForTypeInCategory(categoryNombre: string, typeName: string): string {
  const base = typeName;
  const a = categoryNombre.trim().toLocaleLowerCase("es");
  const b = base.trim().toLocaleLowerCase("es");
  if (a === b) return `${base} (tipo de artículo)`;
  return base;
}

function setAttr(
  setDraft: Dispatch<SetStateAction<Record<string, unknown>>>,
  key: string,
  value: string,
) {
  setDraft((prev) => {
    const t = value.trim();
    const next = { ...prev };
    if (!t) delete next[key];
    else next[key] = t;
    return next;
  });
}

function stableStringify(value: unknown): string {
  if (value === null || value === undefined) return "null";
  if (typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort((a, b) => a.localeCompare(b, "en"));
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`).join(",")}}`;
}

export function InventarioProductForm({
  onCreated,
  variant = "standalone",
  initialProduct = null,
  /** Precarga para duplicar: mismo flujo que alta; el producto se crea solo al guardar. */
  prefillDuplicateDraft = null,
  editReturnHref,
}: {
  onCreated?: () => void;
  variant?: "standalone" | "modal";
  /** Si se pasa, el formulario actúa en modo edición y llama a `updateProduct`. */
  initialProduct?: ProductEditFormInitial | null;
  prefillDuplicateDraft?: ProductEditFormInitial | null;
  /** En edición: destino de Cancelar y tras guardar (ficha o listado). */
  editReturnHref?: string;
}) {
  const router = useRouter();
  const editHydratedRef = useRef(false);
  const [catalog, setCatalog] = useState<ProductCategoryFormOption[]>([]);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<number | "">("");
  const [typeProductId, setTypeProductId] = useState<number | "">("");
  const isModal = variant === "modal";
  const isEdit = initialProduct !== null && initialProduct !== undefined;
  const isDuplicatePrefill = Boolean(prefillDuplicateDraft);
  const showInventoryExtras = isEdit || isDuplicatePrefill;

  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [brandOptions, setBrandOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [brandsLoading, setBrandsLoading] = useState(false);
  const [sku, setSku] = useState("");
  const [barcode, setBarcode] = useState("");
  const [oemReference, setOemReference] = useState("");
  const [location, setLocation] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [priceTaxRate, setPriceTaxRate] = useState(TAX_RATE);
  const [priceExcludingTax, setPriceExcludingTax] = useState("");
  const [pricePvp, setPricePvp] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [stock, setStock] = useState("");
  const [minStock, setMinStock] = useState("");

  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [attributesDraft, setAttributesDraft] = useState<Record<string, unknown>>({});

  const selectedRow = useMemo(() => {
    if (categoryId === "") return null;
    return catalog.find((c) => c.id === categoryId) ?? null;
  }, [catalog, categoryId]);

  const typesForCategory = useMemo(() => {
    if (!selectedRow) return [];
    return [...selectedRow.allowedTypes].sort((a, b) =>
      a.typeName.localeCompare(b.typeName, "es", { sensitivity: "base" }),
    );
  }, [selectedRow]);

  useEffect(() => {
    if (!selectedRow || typeProductId === "") return;
    const ok = typesForCategory.some((t) => t.id === typeProductId);
    if (!ok) {
      const first = typesForCategory[0];
      setTypeProductId(first ? first.id : "");
    }
  }, [selectedRow, typeProductId, typesForCategory]);

  const isAttributesOpen = Boolean(selectedRow);

  useEffect(() => {
    let cancelled = false;
    setBrandsLoading(true);
    listDistinctBrands()
      .then((brands) => {
        if (cancelled) return;
        const opts = brands
          .map((b) => ({ value: b, label: b }))
          .sort((a, b) => a.label.localeCompare(b.label, "es", { sensitivity: "base" }));
        setBrandOptions(opts);
      })
      .catch(() => {
        if (cancelled) return;
        setBrandOptions([]);
      })
      .finally(() => {
        if (cancelled) return;
        setBrandsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    listProductCatalogForForm()
      .then((rows) => {
        if (cancelled) return;
        setCatalog(rows);
        setCatalogError(null);
      })
      .catch(() => {
        if (cancelled) return;
        setCatalog([]);
        setCatalogError("No se pudo cargar el catálogo de categorías.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const p = initialProduct ?? prefillDuplicateDraft;
    if (!p || catalog.length === 0) return;
    if (editHydratedRef.current) return;
    editHydratedRef.current = true;
    setName(p.name);
    setBrand(p.brand ?? "");
    setSku(p.sku ?? "");
    setBarcode(p.barcode ?? "");
    setOemReference(p.oemReference ?? "");
    setLocation(p.location ?? "");
    setIsActive(p.isActive);
    setCategoryId(p.categoryId);
    setTypeProductId(p.typeProductId);
    const rate = Number.isFinite(p.taxRate) && p.taxRate >= 0 ? p.taxRate : TAX_RATE;
    setPriceTaxRate(rate);
    const pe = p.priceExcludingTax;
    const peStr = Number.isFinite(pe) ? pe.toFixed(2) : "";
    setPriceExcludingTax(peStr);
    setPricePvp(peStr ? (Number(peStr) * (1 + rate)).toFixed(2) : "");
    const cp = p.costPrice;
    setCostPrice(Number.isFinite(cp) ? cp.toFixed(2) : "");
    setStock(String(p.stock));
    setMinStock(String(p.minStock));
    const attrs = p.attributes;
    if (typeof attrs === "object" && attrs !== null && !Array.isArray(attrs)) {
      setAttributesDraft({ ...(attrs as Record<string, unknown>) });
    } else {
      setAttributesDraft({});
    }
  }, [initialProduct, prefillDuplicateDraft, catalog]);

  const nameTrim = name.trim();
  const priceTrim = priceExcludingTax.trim();
  const costTrim = costPrice.trim();
  const normalizedPriceTrim = priceTrim ? priceTrim : "0";
  const normalizedCostTrim = costTrim ? costTrim : "0";
  const priceNumber = Number(normalizedPriceTrim);
  const costNumber = Number(normalizedCostTrim);
  const profitMarginLabel = useMemo(() => {
    if (!Number.isFinite(costNumber) || costNumber <= 0) return "—";
    if (!Number.isFinite(priceNumber)) return "—";
    const pct = ((priceNumber - costNumber) / costNumber) * 100;
    if (!Number.isFinite(pct)) return "—";
    return `${pct.toFixed(2)}%`;
  }, [priceNumber, costNumber]);
  const stockNumber = stock.trim() ? Number(stock) : 0;
  const minStockNumber = minStock.trim() ? Number(minStock) : 10;

  const categoryOk = categoryId !== "" && Boolean(selectedRow);

  const cleanAttributes = (attrs: Record<string, unknown>) => {
    const cleaned: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined) continue;
      if (typeof v === "string") {
        const t = v.trim();
        if (!t) continue;
        cleaned[k] = t;
        continue;
      }
      if (Array.isArray(v)) {
        const filtered = v.filter((x) => typeof x === "string" && x.trim());
        if (filtered.length === 0) continue;
        cleaned[k] = filtered.map((s) => String(s).trim());
        continue;
      }
      cleaned[k] = v;
    }
    return cleaned;
  };

  const isDirty = useMemo(() => {
    if (!isEdit || !initialProduct) return true; // en alta/duplicar permitimos guardar si es válido

    const norm = (v: string | null | undefined) => (v ?? "").trim();
    const numFromMoney = (v: string) => {
      const t = v.trim();
      if (!t) return 0;
      const n = Number(t);
      return Number.isFinite(n) ? n : NaN;
    };
    const numFromInt = (v: string) => {
      const t = v.trim();
      if (!t) return 0;
      const n = Number(t);
      return Number.isFinite(n) ? Math.trunc(n) : NaN;
    };

    if (norm(name) !== norm(initialProduct.name)) return true;
    if (norm(brand) !== norm(initialProduct.brand)) return true;
    if (norm(sku) !== norm(initialProduct.sku)) return true;
    if (norm(barcode) !== norm(initialProduct.barcode)) return true;
    if (norm(oemReference) !== norm(initialProduct.oemReference)) return true;
    if (norm(location) !== norm(initialProduct.location)) return true;

    if (categoryId !== initialProduct.categoryId) return true;
    if (typeProductId !== initialProduct.typeProductId) return true;
    if (isActive !== initialProduct.isActive) return true;

    const p0 = initialProduct.priceExcludingTax;
    const c0 = initialProduct.costPrice;
    const p1 = numFromMoney(priceExcludingTax);
    const c1 = numFromMoney(costPrice);
    if (!Number.isFinite(p1) || !Number.isFinite(c1)) return true;
    if (Math.abs(p1 - p0) > 0.0001) return true;
    if (Math.abs(c1 - c0) > 0.0001) return true;

    if (Math.abs(priceTaxRate - initialProduct.taxRate) > 0.000001) return true;

    const s1 = numFromInt(stock);
    const m1 = numFromInt(minStock);
    if (!Number.isFinite(s1) || !Number.isFinite(m1)) return true;
    if (s1 !== initialProduct.stock) return true;
    if (m1 !== initialProduct.minStock) return true;

    const initialAttrs =
      initialProduct.attributes &&
      typeof initialProduct.attributes === "object" &&
      !Array.isArray(initialProduct.attributes)
        ? (initialProduct.attributes as Record<string, unknown>)
        : {};
    const a0 = stableStringify(cleanAttributes(initialAttrs));
    const a1 = stableStringify(cleanAttributes(attributesDraft));
    if (a0 !== a1) return true;

    return false;
  }, [
    isEdit,
    initialProduct,
    name,
    brand,
    sku,
    barcode,
    oemReference,
    location,
    categoryId,
    typeProductId,
    isActive,
    priceExcludingTax,
    costPrice,
    priceTaxRate,
    stock,
    minStock,
    attributesDraft,
  ]);

  const canSubmit =
    !pending &&
    Boolean(nameTrim) &&
    categoryOk &&
    typeProductId !== "" &&
    Number.isFinite(priceNumber) &&
    priceNumber >= 0 &&
    Number.isFinite(costNumber) &&
    costNumber >= 0 &&
    Number.isFinite(stockNumber) &&
    stockNumber >= 0 &&
    Number.isFinite(minStockNumber) &&
    minStockNumber >= 0 &&
    (!isEdit || isDirty);

  const handlePriceExcludingTaxChange = (nextValue: string) => {
    const normalized = nextValue.replace(",", ".");
    setPriceExcludingTax(normalized);
    const trimmed = normalized.trim();
    if (!trimmed) {
      setPricePvp("");
      return;
    }
    const n = Number(trimmed);
    if (!Number.isFinite(n) || n < 0) {
      setPricePvp("");
      return;
    }
    setPricePvp((n * (1 + priceTaxRate)).toFixed(2));
  };

  const handlePricePvpChange = (nextValue: string) => {
    const normalized = nextValue.replace(",", ".");
    setPricePvp(normalized);
    const trimmed = normalized.trim();
    if (!trimmed) {
      setPriceExcludingTax("");
      return;
    }
    const n = Number(trimmed);
    if (!Number.isFinite(n) || n < 0) {
      setPriceExcludingTax("");
      return;
    }
    setPriceExcludingTax((n / (1 + priceTaxRate)).toFixed(2));
  };


  const catNombre = selectedRow?.categoryName;

  return (
    <section
      className={
        isModal
          ? "bg-transparent"
          : "rounded-2xl border border-slate-200/90 bg-white shadow-sm"
      }
    >
      {isModal ? (
        success ? <div className="mb-4 text-sm font-medium text-green-700">{success}</div> : null
      ) : (
        <div className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-brand-inkStrong">Añadir producto</h2>
            <p className="mt-1 text-sm text-brand-inkMuted">
              Rubro (categoría) y tipo de artículo deben coincidir con la matriz del catálogo.
            </p>
          </div>
          {success ? <div className="text-sm font-medium text-green-700">{success}</div> : null}
        </div>
      )}

      {catalogError ? (
        <div
          className={
            isModal
              ? "mb-4 rounded-xl border border-amber-200/90 bg-amber-50 px-3 py-2 text-sm text-amber-900"
              : "mx-5 mb-2 rounded-xl border border-amber-200/90 bg-amber-50 px-3 py-2 text-sm text-amber-900"
          }
        >
          {catalogError}
        </div>
      ) : null}

      <form
        className={isModal ? "grid gap-4" : "grid gap-4 px-5 pb-5"}
        onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          setSuccess(null);

          const nameTrim = name.trim();
          const brandTrim = brand.trim();
          const skuTrim = sku.trim();
          const barcodeTrim = barcode.trim();
          const priceTrim = priceExcludingTax.trim();
          const costTrim = costPrice.trim();
          const stockNumber = stock.trim() ? Number(stock) : 0;
          const minStockNumber = minStock.trim() ? Number(minStock) : 10;

          if (!nameTrim) return setError("El nombre del producto es obligatorio.");
          if (categoryId === "") return setError("La categoría es obligatoria.");
          if (!selectedRow) return setError("Categoría inválida.");
          if (typeProductId === "") return setError("El tipo de producto es obligatorio.");

          const normalizedPriceTrim = priceTrim ? priceTrim : "0";
          const normalizedCostTrim = costTrim ? costTrim : "0";
          const priceNumber = Number(normalizedPriceTrim);
          if (!Number.isFinite(priceNumber) || priceNumber < 0) {
            return setError("El precio debe ser un número válido (>= 0).");
          }
          const costNumber = Number(normalizedCostTrim);
          if (!Number.isFinite(costNumber) || costNumber < 0) {
            return setError("El costo debe ser un número válido (>= 0).");
          }
          if (!Number.isFinite(stockNumber) || stockNumber < 0) {
            return setError(
              isEdit
                ? "El stock debe ser un número válido (>= 0)."
                : "El stock inicial debe ser un número válido (>= 0).",
            );
          }
          if (!Number.isFinite(minStockNumber) || minStockNumber < 0) {
            return setError("El stock mínimo debe ser un número válido (>= 0).");
          }
          const oemTrim = oemReference.trim();
          try {
            setPending(true);
            if (isEdit && initialProduct) {
              await updateProduct({
                id: initialProduct.id,
                name: nameTrim,
                brand: brandTrim || undefined,
                sku: skuTrim || undefined,
                barcode: barcodeTrim || undefined,
                oemReference: oemTrim || undefined,
                categoryId: selectedRow.id,
                typeProductId: typeProductId as number,
                priceExcludingTax: normalizedPriceTrim,
                costPrice: normalizedCostTrim,
                stock: Math.floor(stockNumber),
                minStock: Math.floor(minStockNumber),
                location: location.trim() || undefined,
                attributes: cleanAttributes({ ...attributesDraft }),
                isService: selectedRow.categoryName === CATEGORY_LABEL_ES.servicio,
                isActive,
              });
              setSuccess("Cambios guardados.");
              startTransition(() => {
                router.push(editReturnHref ?? `/inventario/${initialProduct.id}`);
              });
            } else {
              const created = await createProduct({
                name: nameTrim,
                brand: brandTrim || undefined,
                sku: skuTrim || undefined,
                barcode: barcodeTrim || undefined,
                oemReference: oemTrim || undefined,
                categoryId: selectedRow.id,
                typeProductId: typeProductId as number,
                priceExcludingTax: normalizedPriceTrim,
                costPrice: normalizedCostTrim,
                stock: Math.floor(stockNumber),
                minStock: Math.floor(minStockNumber),
                isService: selectedRow.categoryName === CATEGORY_LABEL_ES.servicio,
                attributes: cleanAttributes({ ...attributesDraft }),
                ...(isDuplicatePrefill
                  ? {
                      location: location.trim() || null,
                      isActive,
                      taxRate: priceTaxRate,
                    }
                  : {}),
              });

              setSuccess(
                isDuplicatePrefill ? "Copia guardada en el catálogo." : "Producto creado correctamente.",
              );
              onCreated?.();

              if (isDuplicatePrefill) {
                startTransition(() => {
                  router.push(`/inventario/${created.id}`);
                });
                return;
              }

              setName("");
              setBrand("");
              setSku("");
              setBarcode("");
              setOemReference("");
              setStock("");
              setMinStock("");
              setPriceExcludingTax("");
              setPricePvp("");
              setCostPrice("");
              setCategoryId("");
              setTypeProductId("");
              setAttributesDraft({});
            }
          } catch (err) {
            const msg = err instanceof Error ? err.message : "Error guardando el producto.";
            setError(msg);
          } finally {
            setPending(false);
          }
        }}
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <div className="grid gap-4 md:grid-cols-4">
              <div className="space-y-2 md:col-span-3">
                <label className="block text-sm font-medium text-brand-ink">
                  Nombre del producto <span className="ml-1 text-red-500" aria-hidden>*</span>
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Aceite 5W-30"
                  className={inputClassName}
                  autoComplete="off"
                />
              </div>
              <div className="space-y-2 md:col-span-1">
                <label className="block text-sm font-medium text-brand-ink">Marca</label>
                <ComboboxSelect
                  ariaLabel="Marca"
                  value={brand}
                  onChange={setBrand}
                  placeholder="Ej. Mobil"
                  options={brandOptions}
                  emptyMessage={brandsLoading ? "Cargando…" : "Escribe tu marca…"}
                />
              </div>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-brand-ink">
                  Categoría (rubro) <span className="ml-1 text-red-500" aria-hidden>*</span>
                </label>
                <Select
                  ariaLabel="Categoría del producto"
                  value={categoryId === "" ? "" : String(categoryId)}
                  placeholder={catalogError ? "Error al cargar catálogo" : "Selecciona rubro…"}
                  disabled={Boolean(catalogError) || catalog.length === 0}
                  options={[...catalog]
                    .sort((a, b) =>
                      a.categoryName.localeCompare(b.categoryName, "es", { sensitivity: "base" }),
                    )
                    .map((c) => ({
                      value: String(c.id),
                      label: c.categoryName,
                    }))}
                  onChange={(next) => {
                    if (!next) {
                      setCategoryId("");
                      setTypeProductId("");
                      setAttributesDraft({});
                      return;
                    }
                    const id = Number(next);
                    if (!Number.isFinite(id)) return;
                    setCategoryId(id);
                    const row = catalog.find((c) => c.id === id);
                    if (!row) {
                      setTypeProductId("");
                      return;
                    }
                    const sortedTypes = [...row.allowedTypes].sort((a, b) =>
                      a.typeName.localeCompare(b.typeName, "es", { sensitivity: "base" }),
                    );
                    const first = sortedTypes[0];
                    setTypeProductId(first ? first.id : "");
                    setAttributesDraft({});
                  }}
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-brand-ink">
                  Tipo de artículo <span className="ml-1 text-red-500" aria-hidden>*</span>
                </label>
                <Select
                  ariaLabel="Tipo de producto"
                  value={typeProductId === "" ? "" : String(typeProductId)}
                  placeholder="Elige tipo…"
                  disabled={typesForCategory.length === 0}
                  options={typesForCategory.map((t) => ({
                    value: String(t.id),
                    label: selectedRow
                      ? labelForTypeInCategory(selectedRow.categoryName, t.typeName)
                      : t.typeName,
                  }))}
                  onChange={(next) => {
                    if (!next) {
                      setTypeProductId("");
                      return;
                    }
                    const id = Number(next);
                    setTypeProductId(Number.isFinite(id) ? id : "");
                  }}
                />
              </div>
            </div>
          </div>

          <div className="md:col-span-2">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-brand-ink">PVP (con IVA)</label>
                <input
                  inputMode="decimal"
                  type="number"
                  step="0.01"
                  value={pricePvp}
                  onChange={(e) => handlePricePvpChange(e.target.value)}
                  placeholder="0,00"
                  className={inputClassName}
                />
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-medium text-brand-ink">Precio (sin IVA)</label>
                <input
                  inputMode="decimal"
                  type="number"
                  step="0.01"
                  value={priceExcludingTax}
                  onChange={(e) => handlePriceExcludingTaxChange(e.target.value)}
                  placeholder="0,00"
                  className={inputClassName}
                />
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-medium text-brand-ink">Costo</label>
                <input
                  inputMode="decimal"
                  type="number"
                  step="0.01"
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                  placeholder="0,00"
                  className={inputClassName}
                />
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-medium text-brand-ink">Margen % (sobre costo)</label>
                <div
                  className={`${inputClassName} flex items-center tabular-nums text-brand-inkMuted`}
                  aria-live="polite"
                >
                  {profitMarginLabel}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-brand-ink">SKU</label>
            <input
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="Opcional · ej. SG-001"
              className={inputClassName}
              autoComplete="off"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-brand-ink">Código de barras</label>
            <input
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              placeholder="Opcional"
              className={inputClassName}
              autoComplete="off"
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <label className="block text-sm font-medium text-brand-ink">Referencia OEM</label>
            <input
              value={oemReference}
              onChange={(e) => setOemReference(e.target.value)}
              placeholder="Opcional · referencia del fabricante"
              className={inputClassName}
              autoComplete="off"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-brand-ink">
              {showInventoryExtras ? "Stock" : "Stock inicial"}
            </label>
            <input
              inputMode="numeric"
              type="number"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              placeholder="0"
              className={inputClassName}
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-brand-ink">Stock mínimo</label>
            <input
              inputMode="numeric"
              type="number"
              value={minStock}
              onChange={(e) => setMinStock(e.target.value)}
              placeholder="10"
              className={inputClassName}
            />
          </div>

          {showInventoryExtras ? (
            <>
              <div className="space-y-2 md:col-span-2">
                <label className="block text-sm font-medium text-brand-ink">Ubicación en almacén</label>
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Opcional · pasillo, estante…"
                  className={inputClassName}
                  autoComplete="off"
                />
              </div>
              <div className="md:col-span-2">
                <SwitchField
                  id="producto-activo"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  title="Estado del producto"
                  description={
                    isActive
                      ? "Activo. Se muestra en el catálogo y en los listados."
                      : "Inactivo. No se muestra en el catálogo ni en los listados."
                  }
                />
              </div>
            </>
          ) : null}

          {isAttributesOpen && catNombre === CATEGORY_LABEL_ES.lubricantes ? (
            <div className="space-y-3 md:col-span-2">
              <p className="text-sm font-medium text-brand-ink">Detalle lubricante</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  className={inputClassName}
                  placeholder="Viscosidad (ej. 5W-30)"
                  value={String(attributesDraft.viscosity ?? "")}
                  onChange={(e) => setAttr(setAttributesDraft, "viscosity", e.target.value)}
                />
                <input
                  className={inputClassName}
                  placeholder="Base (ej. Sintético)"
                  value={String(attributesDraft.baseType ?? "")}
                  onChange={(e) => setAttr(setAttributesDraft, "baseType", e.target.value)}
                />
                <input
                  className={inputClassName}
                  placeholder="Presentación (ej. 4 L)"
                  value={String(attributesDraft.containerSize ?? "")}
                  onChange={(e) => setAttr(setAttributesDraft, "containerSize", e.target.value)}
                />
                <input
                  className={inputClassName}
                  placeholder="Uso (ej. Motor gasolina)"
                  value={String(attributesDraft.useType ?? "")}
                  onChange={(e) => setAttr(setAttributesDraft, "useType", e.target.value)}
                />
              </div>
            </div>
          ) : null}

          {isAttributesOpen && catNombre === CATEGORY_LABEL_ES.filtros ? (
            <div className="space-y-3 md:col-span-2">
              <p className="text-sm font-medium text-brand-ink">Detalle filtro</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Select
                  ariaLabel="Rol de filtro"
                  value={String(attributesDraft.filterCategory ?? "")}
                  placeholder="Rol (aceite, aire…)"
                  options={[
                    { value: "Oil", label: "Aceite" },
                    { value: "Air", label: "Aire motor" },
                    { value: "Cabin", label: "Cabina / AC" },
                    { value: "Fuel", label: "Combustible" },
                  ]
                    .slice()
                    .sort((a, b) =>
                      a.label.localeCompare(b.label, "es", { sensitivity: "base" }),
                    )}
                  onChange={(v) => setAttr(setAttributesDraft, "filterCategory", v)}
                />
                <input
                  className={inputClassName}
                  placeholder="Código OEM"
                  value={String(attributesDraft.oemCode ?? "")}
                  onChange={(e) => setAttr(setAttributesDraft, "oemCode", e.target.value)}
                />
                <input
                  className={inputClassName}
                  placeholder="Referencia cruzada"
                  value={String(attributesDraft.crossReference ?? "")}
                  onChange={(e) => setAttr(setAttributesDraft, "crossReference", e.target.value)}
                />
              </div>
            </div>
          ) : null}

          {isAttributesOpen &&
          (catNombre === CATEGORY_LABEL_ES.repuestos || catNombre === CATEGORY_LABEL_ES.electrico) ? (
            <div className="space-y-3 md:col-span-2">
              <p className="text-sm font-medium text-brand-ink">Detalle repuesto / eléctrico</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  className={inputClassName}
                  placeholder="Compatibilidad"
                  value={String(attributesDraft.compatibility ?? "")}
                  onChange={(e) => setAttr(setAttributesDraft, "compatibility", e.target.value)}
                />
                <input
                  className={inputClassName}
                  placeholder="Posición"
                  value={String(attributesDraft.position ?? "")}
                  onChange={(e) => setAttr(setAttributesDraft, "position", e.target.value)}
                />
                <input
                  className={inputClassName}
                  placeholder="Especificaciones"
                  value={String(attributesDraft.techSpecs ?? "")}
                  onChange={(e) => setAttr(setAttributesDraft, "techSpecs", e.target.value)}
                />
                <input
                  className={inputClassName}
                  placeholder="Subsistema"
                  value={String(attributesDraft.subSystem ?? "")}
                  onChange={(e) => setAttr(setAttributesDraft, "subSystem", e.target.value)}
                />
              </div>
            </div>
          ) : null}

          {isAttributesOpen && catNombre === CATEGORY_LABEL_ES.aditivos ? (
            <div className="space-y-3 md:col-span-2">
              <p className="text-sm font-medium text-brand-ink">Detalle químico / aditivo</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  className={inputClassName}
                  placeholder="Función"
                  value={String(attributesDraft.function ?? "")}
                  onChange={(e) => setAttr(setAttributesDraft, "function", e.target.value)}
                />
                <input
                  className={inputClassName}
                  placeholder="Aplicación"
                  value={String(attributesDraft.application ?? "")}
                  onChange={(e) => setAttr(setAttributesDraft, "application", e.target.value)}
                />
                <input
                  className={inputClassName}
                  placeholder="Volumen"
                  value={String(attributesDraft.volume ?? "")}
                  onChange={(e) => setAttr(setAttributesDraft, "volume", e.target.value)}
                />
              </div>
            </div>
          ) : null}

          {isAttributesOpen && catNombre === CATEGORY_LABEL_ES.pernosYFijaciones ? (
            <div className="space-y-3 md:col-span-2">
              <p className="text-sm font-medium text-brand-ink">Detalle tornillería</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  className={inputClassName}
                  placeholder="Tamaño (mm)"
                  value={String(attributesDraft.size ?? "")}
                  onChange={(e) => setAttr(setAttributesDraft, "size", e.target.value)}
                />
                <input
                  className={inputClassName}
                  placeholder="Paso de rosca"
                  value={String(attributesDraft.threadPitch ?? "")}
                  onChange={(e) => setAttr(setAttributesDraft, "threadPitch", e.target.value)}
                />
                <input
                  className={inputClassName}
                  placeholder="Longitud"
                  value={String(attributesDraft.length ?? "")}
                  onChange={(e) => setAttr(setAttributesDraft, "length", e.target.value)}
                />
                <input
                  className={inputClassName}
                  placeholder="Grado / material"
                  value={String(attributesDraft.grade ?? "")}
                  onChange={(e) => setAttr(setAttributesDraft, "grade", e.target.value)}
                />
              </div>
            </div>
          ) : null}

          {isAttributesOpen && catNombre === CATEGORY_LABEL_ES.limpieza ? (
            <div className="space-y-3 md:col-span-2">
              <p className="text-sm font-medium text-brand-ink">Detalle limpieza</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  className={inputClassName}
                  placeholder="Formato de venta"
                  value={String(attributesDraft.saleFormat ?? "")}
                  onChange={(e) => setAttr(setAttributesDraft, "saleFormat", e.target.value)}
                />
                <input
                  className={inputClassName}
                  placeholder="Material"
                  value={String(attributesDraft.material ?? "")}
                  onChange={(e) => setAttr(setAttributesDraft, "material", e.target.value)}
                />
              </div>
            </div>
          ) : null}
        </div>

        {error ? (
          <div className="rounded-xl border border-red-200/90 bg-red-50 px-3 py-2 text-sm text-red-800">
            {error}
          </div>
        ) : null}

        <div className="flex w-full flex-wrap items-center justify-end gap-3">
          <Button
            type="button"
            variant="secondary"
            className="h-11 min-w-[9rem] px-6 text-sm font-semibold shadow-sm hover:border-slate-300/95 hover:bg-slate-50 active:bg-slate-100/90"
            onClick={() => {
              if (isEdit && initialProduct) {
                router.push(editReturnHref ?? `/inventario/${initialProduct.id}`);
                return;
              }
              router.push("/inventario");
            }}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={!canSubmit}
            className="h-11 min-w-[10rem] px-6 text-sm font-semibold shadow-sm hover:brightness-105 hover:shadow-md active:brightness-95"
          >
            {pending ? "Guardando…" : isEdit ? "Guardar cambios" : "Guardar producto"}
          </Button>
        </div>
      </form>
    </section>
  );
}
