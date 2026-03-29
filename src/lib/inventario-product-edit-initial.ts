import type { ProductViewDetail } from "@/services/inventario.service";

export type ProductEditFormInitial = {
  id: number;
  name: string;
  sku: string | null;
  barcode: string | null;
  oemReference: string | null;
  brand: string | null;
  categoryId: number;
  typeProductId: number;
  priceExcludingTax: number;
  costPrice: number;
  taxRate: number;
  stock: number;
  minStock: number;
  location: string | null;
  isService: boolean;
  isActive: boolean;
  attributes: unknown;
};

export function toProductEditFormInitial(p: ProductViewDetail): ProductEditFormInitial {
  return {
    id: p.id,
    name: p.name,
    sku: p.sku,
    barcode: p.barcode,
    oemReference: p.oemReference,
    brand: p.brand,
    categoryId: p.categoryId,
    typeProductId: p.typeProductId,
    priceExcludingTax: p.priceExcludingTax,
    costPrice: p.costPrice,
    taxRate: p.taxRate,
    stock: p.stock,
    minStock: p.minStock,
    location: p.location,
    isService: p.isService,
    isActive: p.isActive,
    attributes: p.attributes,
  };
}

/**
 * Valores iniciales para «Duplicar»: alta como producto nuevo (sin persistir hasta guardar).
 * Mismo criterio que la copia en BD anterior: nombre con « (copia)», sin SKU ni código de barras.
 */
export function toDuplicateDraftInitial(p: ProductViewDetail): ProductEditFormInitial {
  const base = toProductEditFormInitial(p);
  return {
    ...base,
    id: 0,
    name: `${p.name.trim()} (copia)`,
    sku: null,
    barcode: null,
  };
}
