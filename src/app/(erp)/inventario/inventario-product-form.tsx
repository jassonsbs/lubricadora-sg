"use client";

import type { ProductType } from "@prisma/client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  createProduct,
  listDistinctBrands,
  listProductCatalogForForm,
  type ProductCatalogSubtypeOption,
  type ProductCategoryFormOption,
} from "@/services/inventario.service";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { ComboboxSelect } from "@/components/ui/combobox-select";
import { PRODUCT_TYPE_LABEL } from "@/lib/product-ui";

const inputClassName =
  "h-11 w-full rounded-xl border border-slate-200/90 bg-slate-50/80 px-3 text-sm text-brand-inkStrong placeholder:text-brand-inkSubtle outline-none focus:border-slate-300 focus:bg-white focus:ring-2 focus:ring-primary/20";
const TAX_RATE = 0.15;

export function InventarioProductForm({
  onCreated,
  variant = "standalone",
}: {
  onCreated?: () => void;
  variant?: "standalone" | "modal";
}) {
  const router = useRouter();
  const [catalog, setCatalog] = useState<ProductCategoryFormOption[]>([]);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<number | "">("");
  const [productType, setProductType] = useState<ProductType | "">("");
  const [subtype, setSubtype] = useState("");
  const isModal = variant === "modal";

  // Campos básicos:
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [brandOptions, setBrandOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [brandsLoading, setBrandsLoading] = useState(false);
  const [sku, setSku] = useState("");
  const [barcode, setBarcode] = useState("");
  const [priceExcludingTax, setPriceExcludingTax] = useState("");
  const [pricePvp, setPricePvp] = useState("");
  const [costPrice, setCostPrice] = useState("");
  // Para que no se vea "0" o "10" como valor por defecto: iniciamos vacío.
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

  const subtypesForCategory = useMemo(() => {
    if (!selectedRow) return [];
    const code = selectedRow.code as CategoryCode;
    const list = SUBTYPES_BY_CATEGORY[code];
    return list ? [...list] : [];
  }, [selectedRow]);

  const isAttributesOpen = Boolean(selectedRow);

  // Carga de opciones sugeridas de marca (distintas en la DB).
  useEffect(() => {
    let cancelled = false;
    setBrandsLoading(true);
    listDistinctBrands()
      .then((brands) => {
        if (cancelled) return;
        setBrandOptions(brands.map((b) => ({ value: b, label: b })));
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

  // Habilita/deshabilita "Guardar producto" según validación (misma lógica que `onSubmit`).
  const nameTrim = name.trim();
  const skuTrim = sku.trim();
  const barcodeTrim = barcode.trim();
  const subtypeTrim = subtype.trim();
  const priceTrim = priceExcludingTax.trim();
  const costTrim = costPrice.trim();

  const normalizedPriceTrim = priceTrim ? priceTrim : "0";
  const priceNumber = Number(normalizedPriceTrim);
  const costNumber = Number(costTrim);

  const stockNumber = stock.trim() ? Number(stock) : 0;
  const minStockNumber = minStock.trim() ? Number(minStock) : 10;

  const categoryOk = categoryId !== "" && Boolean(selectedRow);
  const canSubmit =
    !pending &&
    Boolean(nameTrim) &&
    categoryOk &&
    Boolean(subtypeTrim) &&
    Number.isFinite(priceNumber) &&
    priceNumber >= 0 &&
    costTrim.length > 0 &&
    Number.isFinite(costNumber) &&
    costNumber >= 0 &&
    Number.isFinite(stockNumber) &&
    stockNumber >= 0 &&
    Number.isFinite(minStockNumber) &&
    minStockNumber >= 0 &&
    (productType === "SERVICE" ? true : Boolean(skuTrim));

  const handlePriceExcludingTaxChange = (nextValue: string) => {
    // `type="number"` suele trabajar con punto. Normalizamos para permitir que el usuario escriba coma.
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

    setPricePvp((n * (1 + TAX_RATE)).toFixed(2));
  };

  const handlePricePvpChange = (nextValue: string) => {
    // `type="number"` suele trabajar con punto. Normalizamos para permitir que el usuario escriba coma.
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

    setPriceExcludingTax((n / (1 + TAX_RATE)).toFixed(2));
  };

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
              Ingresa los datos esenciales para agregar al catálogo.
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
          const subtypeTrim = subtype.trim();
          const priceTrim = priceExcludingTax.trim();
          const costTrim = costPrice.trim();
          // Si el usuario deja vacío, usamos los valores por defecto del negocio.
          const stockNumber = stock.trim() ? Number(stock) : 0;
          const minStockNumber = minStock.trim() ? Number(minStock) : 10;

          if (!nameTrim) return setError("El nombre del producto es obligatorio.");
          if (categoryId === "") return setError("La categoría es obligatoria.");
          if (!selectedRow) return setError("Categoría inválida.");
          if (!subtypeTrim) return setError("El subtipo es obligatorio.");
          // PVP ya no es obligatorio en UI. La base requiere `priceExcludingTax`,
          // así que si el usuario lo dejó vacío guardamos `0`.
          const normalizedPriceTrim = priceTrim ? priceTrim : "0";

          const priceNumber = Number(normalizedPriceTrim);
          if (!Number.isFinite(priceNumber) || priceNumber < 0) {
            return setError("El precio debe ser un número válido (>= 0).");
          }
          const costNumber = Number(costTrim);
          if (!costTrim || !Number.isFinite(costNumber) || costNumber < 0) {
            return setError("El cost price debe ser un número válido (>= 0).");
          }
          if (!Number.isFinite(stockNumber) || stockNumber < 0) {
            return setError("El stock inicial debe ser un número válido (>= 0).");
          }
          if (!Number.isFinite(minStockNumber) || minStockNumber < 0) {
            return setError("El stock mínimo debe ser un número válido (>= 0).");
          }
          if (productType !== "SERVICE" && !skuTrim) {
            return setError("El id es obligatorio.");
          }
          if (productType === "") {
            return setError("Selecciona categoría y subtipo para definir el tipo de producto.");
          }

          try {
            setPending(true);
            await createProduct({
              name: nameTrim,
              brand: brandTrim || undefined,
              sku: skuTrim || undefined,
              barcode: barcodeTrim || undefined,
              type: productType,
              categoryId: selectedRow.id,
              priceExcludingTax: normalizedPriceTrim,
              costPrice: costTrim,
              stock: Math.floor(stockNumber),
              minStock: Math.floor(minStockNumber),
              isService: selectedRow.code === "SERVICE",
              attributes: cleanAttributes({ ...attributesDraft, subtype: subtypeTrim }),
            });

            setSuccess("Producto creado correctamente.");
            onCreated?.();

            setName("");
            setBrand("");
            setSku("");
            setBarcode("");
            setStock("");
            setMinStock("");
            setPriceExcludingTax("");
            setPricePvp("");
            setCostPrice("");
            setCategoryId("");
            setProductType("");
            setSubtype("");
            setAttributesDraft({});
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
                  Nombre del producto{" "}
                  <span className="ml-1 text-red-500" aria-hidden>*</span>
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
                <label className="block text-sm font-medium text-brand-ink">
                  Marca
                </label>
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
                  Categoría <span className="ml-1 text-red-500" aria-hidden>*</span>
                </label>
                <Select
                  ariaLabel="Categoría del producto"
                  value={categoryId === "" ? "" : String(categoryId)}
                  placeholder={catalogError ? "Error al cargar catálogo" : "Selecciona una categoría…"}
                  disabled={Boolean(catalogError) || catalog.length === 0}
                  options={[...catalog]
                    .sort((a, b) =>
                      a.labelEs.localeCompare(b.labelEs, "es", { sensitivity: "base" }),
                    )
                    .map((c) => ({
                      value: String(c.id),
                      label: c.labelEs,
                    }))}
                  onChange={(next) => {
                    if (!next) {
                      setCategoryId("");
                      setProductType("");
                      setSubtype("");
                      setAttributesDraft({});
                      return;
                    }
                    const id = Number(next);
                    if (!Number.isFinite(id)) return;
                    setCategoryId(id);
                    const row = catalog.find((c) => c.id === id);
                    if (!row) {
                      setProductType("");
                      setSubtype("");
                      return;
                    }
                    const code = row.code as CategoryCode;
                    const first = SUBTYPES_BY_CATEGORY[code]?.[0];
                    setProductType(first?.type ?? row.allowedTypes[0]?.code ?? "");
                    setSubtype(first?.label ?? "");
                    setAttributesDraft({});
                  }}
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-brand-ink">
                  Tipo <span className="ml-1 text-red-500" aria-hidden>*</span>
                </label>
                <Select
                  ariaLabel="Subtipo del producto"
                  value={subtype}
                  placeholder="Selecciona…"
                  disabled={subtypesForCategory.length === 0}
                  options={subtypesForCategory.map((s) => ({
                    value: s.label,
                    label: `${s.label} · ${PRODUCT_TYPE_LABEL[s.type]}`,
                  }))}
                  onChange={(next) => {
                    const typed = next as string;
                    setSubtype(typed);
                    const found = subtypesForCategory.find((s) => s.label === typed);
                    if (found) setProductType(found.type);
                  }}
                />
              </div>
            </div>
          </div>

          {/* Fila de precios: PVP, Precio (Sin IVA) y Costo */}
          <div className="md:col-span-2">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-brand-ink">
                  PVP (con IVA)
                </label>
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
                <label className="block text-sm font-medium text-brand-ink">
                  Precio (Sin IVA)
                </label>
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
                <label className="block text-sm font-medium text-brand-ink">
                  Costo
                </label>
                <input
                  inputMode="decimal"
                  type="number"
                  step="0.01"
                  value={costPrice}
                  onChange={(e) => {
                    const normalized = e.target.value.replace(",", ".");
                    setCostPrice(normalized);
                  }}
                  placeholder="0,00"
                  className={inputClassName}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-brand-ink">Código de barras</label>
            <input
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              placeholder="Ej. 7701234567890"
              className={inputClassName}
              autoComplete="off"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-brand-ink">id</label>
            <input
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="Ej. SG-SEED-001"
              className={inputClassName}
              autoComplete="off"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-brand-ink">
              Stock inicial
            </label>
            <input
              inputMode="numeric"
              type="number"
              step="1"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              placeholder="0"
              className={inputClassName}
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-brand-ink">
              Stock mínimo
            </label>
            <input
              inputMode="numeric"
              type="number"
              step="1"
              value={minStock}
              onChange={(e) => setMinStock(e.target.value)}
              placeholder="0"
              className={inputClassName}
            />
          </div>
        </div>

        <div
          className={[
            "transition-all duration-300 ease-in-out overflow-hidden",
            isAttributesOpen ? "max-h-[920px] opacity-100 mt-4" : "max-h-0 opacity-0",
          ].join(" ")}
          aria-hidden={!isAttributesOpen}
        >
          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-4">
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-brand-inkStrong">Atributos Específicos</h3>
            </div>

            {selectedRow?.code === "LUBRICANTES" ? (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-brand-ink">Viscosidad</label>
                  <Select
                    ariaLabel="Viscosidad"
                    value={String(attributesDraft.viscosity ?? "")}
                    placeholder="Selecciona…"
                    options={[
                      { value: "10W-40", label: "10W-40" },
                      { value: "15W-40", label: "15W-40" },
                      { value: "20W-50", label: "20W-50" },
                      { value: "5W-30", label: "5W-30" },
                      { value: "5W-40", label: "5W-40" },
                      { value: "0W-30", label: "0W-30" },
                      { value: "0W-40", label: "0W-40" },
                      { value: "80W-90", label: "80W-90" },
                      { value: "85W-140", label: "85W-140" },
                    ]}
                    onChange={(next) => setAttributesDraft((d) => ({ ...d, viscosity: next }))}
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-brand-ink">Base</label>
                  <Select
                    ariaLabel="Base"
                    value={String(attributesDraft.baseType ?? "")}
                    placeholder="Selecciona…"
                    options={[
                      { value: "Sintético", label: "Sintético" },
                      { value: "Mineral", label: "Mineral" },
                    ]}
                    onChange={(next) => setAttributesDraft((d) => ({ ...d, baseType: next }))}
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-brand-ink">Presentación</label>
                  <Select
                    ariaLabel="Presentación"
                    value={String(attributesDraft.containerSize ?? "")}
                    placeholder="Selecciona…"
                    options={[
                      { value: "Galón", label: "Galón" },
                      { value: "Cuarto", label: "Cuarto" },
                      { value: "Litro", label: "Litro" },
                      { value: "Tambor", label: "Tambor" },
                    ]}
                    onChange={(next) =>
                      setAttributesDraft((d) => ({ ...d, containerSize: next }))
                    }
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-brand-ink">Tipo de Uso</label>
                  <Select
                    ariaLabel="Tipo de Uso"
                    value={String(attributesDraft.useType ?? "")}
                    placeholder="Selecciona…"
                    options={[
                      { value: "Motor", label: "Motor" },
                      { value: "Transmisión", label: "Transmisión" },
                      { value: "Hidráulico", label: "Hidráulico" },
                    ]}
                    onChange={(next) => setAttributesDraft((d) => ({ ...d, useType: next }))}
                  />
                </div>
              </div>
            ) : null}

            {selectedRow?.code === "FILTROS" ? (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-brand-ink">Tipo de filtro</label>
                  <Select
                    ariaLabel="Tipo de filtro"
                    value={String(attributesDraft.filterCategory ?? "")}
                    placeholder="Selecciona…"
                    options={[
                      { value: "Oil", label: "Aceite" },
                      { value: "Air", label: "Aire" },
                      { value: "Fuel", label: "Combustible" },
                      { value: "Cabin", label: "Cabina" },
                    ]}
                    onChange={(next) =>
                      setAttributesDraft((d) => ({ ...d, filterCategory: next }))
                    }
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-brand-ink">Código OEM</label>
                  <input
                    className={inputClassName}
                    placeholder="Ej. 15400-PLM-A01"
                    value={String(attributesDraft.oemCode ?? "")}
                    onChange={(e) => setAttributesDraft((d) => ({ ...d, oemCode: e.target.value }))}
                  />
                </div>

                <div className="space-y-2 md:col-span-2">
                  <label className="block text-sm font-medium text-brand-ink">Ref. Comercial</label>
                  <input
                    className={inputClassName}
                    placeholder="Ej. PH2835, W712, C-111"
                    value={String(attributesDraft.crossReference ?? "")}
                    onChange={(e) =>
                      setAttributesDraft((d) => ({ ...d, crossReference: e.target.value }))
                    }
                  />
                </div>
              </div>
            ) : null}

            {selectedRow?.code === "PERNOS" ? (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-brand-ink">Diámetro</label>
                  <input
                    className={inputClassName}
                    placeholder="Ej. 10mm / 3/8"
                    value={String(attributesDraft.size ?? "")}
                    onChange={(e) => setAttributesDraft((d) => ({ ...d, size: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-brand-ink">Paso</label>
                  <input
                    className={inputClassName}
                    placeholder="Ej. 1.25 / 1.50 / UNC"
                    value={String(attributesDraft.threadPitch ?? "")}
                    onChange={(e) => setAttributesDraft((d) => ({ ...d, threadPitch: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-brand-ink">Longitud</label>
                  <input
                    className={inputClassName}
                    placeholder="Ej. 50mm / 2 in"
                    value={String(attributesDraft.length ?? "")}
                    onChange={(e) => setAttributesDraft((d) => ({ ...d, length: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-brand-ink">Grado/Dureza</label>
                  <input
                    className={inputClassName}
                    placeholder="Ej. 8.8, Grado 5, Acerado"
                    value={String(attributesDraft.grade ?? "")}
                    onChange={(e) => setAttributesDraft((d) => ({ ...d, grade: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-brand-ink">Tipo de cabeza</label>
                  <input
                    className={inputClassName}
                    placeholder="Ej. Hex, Torx, Allen"
                    value={String(attributesDraft.headType ?? "")}
                    onChange={(e) => setAttributesDraft((d) => ({ ...d, headType: e.target.value }))}
                  />
                </div>
              </div>
            ) : null}

            {selectedRow?.code === "ADDITIVE_CHEMICAL" ? (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-brand-ink">Función</label>
                  <input
                    className={inputClassName}
                    placeholder="Ej. Injector Cleaner / Octane Boost / Degreaser"
                    value={String(attributesDraft.function ?? "")}
                    onChange={(e) => setAttributesDraft((d) => ({ ...d, function: e.target.value }))}
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-brand-ink">Aplicación</label>
                  <input
                    className={inputClassName}
                    placeholder="Ej. Fuel Tank / Oil Crankcase / Direct"
                    value={String(attributesDraft.application ?? "")}
                    onChange={(e) => setAttributesDraft((d) => ({ ...d, application: e.target.value }))}
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-brand-ink">Contenido</label>
                  <input
                    className={inputClassName}
                    placeholder="Ej. 250ml, 12oz, 400ml"
                    value={String(attributesDraft.volume ?? "")}
                    onChange={(e) => setAttributesDraft((d) => ({ ...d, volume: e.target.value }))}
                  />
                </div>

                <div className="space-y-2 md:col-span-2">
                  <label className="block text-sm font-medium text-brand-ink">Instrucciones de uso</label>
                  <textarea
                    className="min-h-[88px] w-full resize-y rounded-xl border border-slate-200/90 bg-slate-50/80 px-3 py-2 text-sm text-brand-inkStrong outline-none focus:border-slate-300 focus:bg-white focus:ring-2 focus:ring-primary/20"
                    placeholder="Escribe las instrucciones de uso (ideal: aplicación, cantidad y recomendaciones)."
                    value={String(attributesDraft.useType ?? "")}
                    onChange={(e) => setAttributesDraft((d) => ({ ...d, useType: e.target.value }))}
                  />
                </div>
              </div>
            ) : null}

            {selectedRow?.code === "SPARE_PART" || selectedRow?.code === "ELECTRICO" ? (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-brand-ink">Compatibilidad</label>
                  <input
                    className={inputClassName}
                    placeholder="Ej. Aveo Family / Tucson IX"
                    value={String(attributesDraft.compatibility ?? "")}
                    onChange={(e) => setAttributesDraft((d) => ({ ...d, compatibility: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-brand-ink">Posición</label>
                  <input
                    className={inputClassName}
                    placeholder="Ej. Front / Rear / Left / Right"
                    value={String(attributesDraft.position ?? "")}
                    onChange={(e) => setAttributesDraft((d) => ({ ...d, position: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-brand-ink">Tech specs</label>
                  <input
                    className={inputClassName}
                    placeholder={
                      selectedRow?.code === "ELECTRICO"
                        ? "Ej. H7 55W, 12V 40A, 60 Ah"
                        : "Ej. Ceramic / Iridium / 6-Ribs"
                    }
                    value={String(attributesDraft.techSpecs ?? "")}
                    onChange={(e) => setAttributesDraft((d) => ({ ...d, techSpecs: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-brand-ink">Sub-sistema</label>
                  <input
                    className={inputClassName}
                    placeholder="Ej. Iluminación / Carga / Encendido"
                    value={String(attributesDraft.subSystem ?? "")}
                    onChange={(e) => setAttributesDraft((d) => ({ ...d, subSystem: e.target.value }))}
                  />
                </div>
              </div>
            ) : null}

            {selectedRow?.code === "CLEANING" ? (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-brand-ink">Formato de venta</label>
                  <input
                    className={inputClassName}
                    placeholder="Ej. Unit / Pack / Pound"
                    value={String(attributesDraft.saleFormat ?? "")}
                    onChange={(e) => setAttributesDraft((d) => ({ ...d, saleFormat: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-brand-ink">Material</label>
                  <input
                    className={inputClassName}
                    placeholder="Ej. Microfiber / Cotton / Sponge"
                    value={String(attributesDraft.material ?? "")}
                    onChange={(e) => setAttributesDraft((d) => ({ ...d, material: e.target.value }))}
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="block text-sm font-medium text-brand-ink">Aroma</label>
                  <input
                    className={inputClassName}
                    placeholder="Ej. Lemon / New Car / None"
                    value={String(attributesDraft.scent ?? "")}
                    onChange={(e) => setAttributesDraft((d) => ({ ...d, scent: e.target.value }))}
                  />
                </div>
              </div>
            ) : null}

            {selectedRow?.code === "SERVICE" ? (
              <div className="text-sm text-brand-ink">
                Para este tipo de producto no se requieren atributos adicionales.
              </div>
            ) : null}
          </div>
        </div>

        {error ? (
          <div className="rounded-xl border border-red-200/90 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        <div className="flex justify-end">
          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              type="button"
              onClick={() => router.push("/inventario")}
              disabled={pending}
            >
              Cancelar
            </Button>
            <Button variant="primary" type="submit" disabled={!canSubmit}>
              {pending ? "Guardando…" : "Guardar producto"}
            </Button>
          </div>
        </div>
      </form>
    </section>
  );
}

