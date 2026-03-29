"use server";

import { Prisma } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";

import { prisma } from "@/lib/prisma";
import { displayLabelForTypeProductName } from "@/lib/product-type-display-label";
import { parseProductRouteId } from "@/lib/inventario-route-id";
import { profitMarginPercentDecimal } from "@/lib/product-profit-margin";
import type { StockBadgeKind } from "@/lib/inventario-stock-badge";
import { priceWithTaxIncludedFromRate } from "@/lib/vat";

export type ProductTypeFormOption = {
  id: number;
  typeName: string;
};

export type ProductCategoryFormOption = {
  id: number;
  categoryName: string;
  allowedTypes: ProductTypeFormOption[];
};

export async function listProductCatalogForForm(): Promise<ProductCategoryFormOption[]> {
  const rows = await prisma.productCategory.findMany({
    orderBy: { sortOrder: "asc" },
    include: {
      typeProducts: { orderBy: { position: "asc" } },
    },
  });

  return rows.map((r) => ({
    id: r.id,
    categoryName: r.categoryName,
    allowedTypes: r.typeProducts.map((t) => ({
      id: t.id,
      typeName: displayLabelForTypeProductName(t.nameTypeProduct),
    })),
  }));
}

/** Categorías para el filtro de la tabla de inventario (orden de catálogo). */
export async function listInventoryCategoryFilterOptions(): Promise<
  { id: number; categoryName: string }[]
> {
  const rows = await prisma.productCategory.findMany({
    orderBy: { sortOrder: "asc" },
    select: { id: true, categoryName: true },
  });
  return rows.map((r) => ({ id: r.id, categoryName: r.categoryName }));
}

/** Opciones para el filtro «tipo» en la tabla de inventario. */
export async function listInventoryTypeFilterOptions(): Promise<
  { id: number; typeName: string; categoryName: string }[]
> {
  const rows = await prisma.typeProduct.findMany({
    orderBy: [{ category: { sortOrder: "asc" } }, { position: "asc" }],
    select: {
      id: true,
      nameTypeProduct: true,
      category: { select: { categoryName: true } },
    },
  });
  return rows.map((r) => ({
    id: r.id,
    typeName: displayLabelForTypeProductName(r.nameTypeProduct),
    categoryName: r.category.categoryName,
  }));
}

export type ProductTableRow = {
  id: number;
  name: string;
  sku: string | null;
  barcode: string | null;
  brand: string | null;
  category: string;
  typeProductId: number;
  typeName: string;
  stock: number;
  minStock: number;
  isActive: boolean;
  location: string | null;
  priceExcludingTax: number;
  /** ((PVP sin IVA − costo) / costo) × 100; null si costo ≤ 0. */
  profitMarginPercent: number | null;
  oemReference: string | null;
};

/** Select estable para listado/ficha (evita condicionales con `_dmmf`, frágiles en dev + Proxy). */
const productTableListSelect = {
  id: true,
  name: true,
  sku: true,
  barcode: true,
  brand: true,
  category: { select: { categoryName: true } },
  typeProduct: { select: { id: true, nameTypeProduct: true } },
  stock: true,
  minStock: true,
  isActive: true,
  location: true,
  priceExcludingTax: true,
  profitMarginPercent: true,
  oemReference: true,
} satisfies Prisma.ProductSelect;

export type InventoryTableStockStatusFilter = StockBadgeKind | "ALL";

export async function listProductsTable(params: {
  page: number;
  pageSize: number;
  search?: string;
  typeProductId?: number | "ALL";
  categoryId?: number | "ALL";
  stockStatus?: InventoryTableStockStatusFilter;
}): Promise<{ rows: ProductTableRow[]; total: number }> {
  const page = Math.max(1, Number(params.page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(params.pageSize) || 10));
  const skip = (page - 1) * pageSize;

  const andParts: Prisma.ProductWhereInput[] = [];

  const q = params.search?.trim();
  if (q) {
    const mode = "insensitive" as const;
    const or: Prisma.ProductWhereInput[] = [
      { name: { contains: q, mode } },
      { sku: { contains: q, mode } },
      { barcode: { contains: q, mode } },
      { brand: { contains: q, mode } },
      { category: { categoryName: { contains: q, mode } } },
      { typeProduct: { nameTypeProduct: { contains: q, mode } } },
      { oemReference: { contains: q, mode } },
    ];
    andParts.push({ OR: or });
  }
  const td = params.typeProductId;
  if (td !== undefined && td !== "ALL") {
    andParts.push({ typeProductId: td });
  }
  const catId = params.categoryId;
  if (catId !== undefined && catId !== "ALL") {
    andParts.push({ categoryId: catId });
  }

  const st = params.stockStatus;
  if (st !== undefined && st !== "ALL") {
    const f = prisma.product.fields;
    switch (st) {
      case "inactive":
        andParts.push({ isActive: false });
        break;
      case "out_of_stock":
        andParts.push({ isActive: true, stock: 0 });
        break;
      case "low_stock":
        andParts.push({
          isActive: true,
          minStock: { gt: 0 },
          stock: { gt: 0, lt: f.minStock },
        });
        break;
      case "active":
        andParts.push({
          isActive: true,
          stock: { not: 0 },
          OR: [{ minStock: { lte: 0 } }, { stock: { gte: f.minStock } }],
        });
        break;
      default:
        break;
    }
  }

  const where: Prisma.ProductWhereInput =
    andParts.length === 0 ? {} : andParts.length === 1 ? andParts[0]! : { AND: andParts };

  const [raw, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: [{ name: "asc" }],
      select: productTableListSelect,
    }),
    prisma.product.count({ where }),
  ]);

  type ProductRowRaw = {
    id: number;
    name: string;
    sku: string | null;
    barcode: string | null;
    brand: string | null;
    category: { categoryName: string };
    typeProduct: { id: number; nameTypeProduct: string };
    stock: number;
    minStock: number;
    isActive: boolean;
    location: string | null;
    priceExcludingTax: Prisma.Decimal;
    profitMarginPercent: Prisma.Decimal | null;
    oemReference: string | null;
  };

  const rows: ProductTableRow[] = (raw as unknown as ProductRowRaw[]).map((p) => ({
    id: p.id,
    name: p.name,
    sku: p.sku,
    barcode: p.barcode,
    brand: p.brand,
    category: p.category.categoryName,
    typeProductId: p.typeProduct.id,
    typeName: displayLabelForTypeProductName(p.typeProduct.nameTypeProduct),
    stock: p.stock,
    minStock: p.minStock,
    isActive: p.isActive !== false,
    location: p.location,
    priceExcludingTax: Number(p.priceExcludingTax),
    profitMarginPercent:
      p.profitMarginPercent === null || p.profitMarginPercent === undefined
        ? null
        : Number(p.profitMarginPercent),
    oemReference: p.oemReference,
  }));

  return { rows, total };
}

/**
 * Exportación: trae TODAS las filas que coinciden con filtros/búsqueda,
 * sin paginación.
 */
export async function listProductsTableForExport(params: {
  search?: string;
  typeProductId?: number | "ALL";
  categoryId?: number | "ALL";
  stockStatus?: InventoryTableStockStatusFilter;
}): Promise<ProductTableRow[]> {
  const andParts: Prisma.ProductWhereInput[] = [];

  const q = params.search?.trim();
  if (q) {
    const mode = "insensitive" as const;
    const or: Prisma.ProductWhereInput[] = [
      { name: { contains: q, mode } },
      { sku: { contains: q, mode } },
      { barcode: { contains: q, mode } },
      { brand: { contains: q, mode } },
      { category: { categoryName: { contains: q, mode } } },
      { typeProduct: { nameTypeProduct: { contains: q, mode } } },
      { oemReference: { contains: q, mode } },
    ];
    andParts.push({ OR: or });
  }

  const td = params.typeProductId;
  if (td !== undefined && td !== "ALL") {
    andParts.push({ typeProductId: td });
  }

  const catId = params.categoryId;
  if (catId !== undefined && catId !== "ALL") {
    andParts.push({ categoryId: catId });
  }

  const st = params.stockStatus;
  if (st !== undefined && st !== "ALL") {
    const f = prisma.product.fields;
    switch (st) {
      case "inactive":
        andParts.push({ isActive: false });
        break;
      case "out_of_stock":
        andParts.push({ isActive: true, stock: 0 });
        break;
      case "low_stock":
        andParts.push({
          isActive: true,
          minStock: { gt: 0 },
          stock: { gt: 0, lt: f.minStock },
        });
        break;
      case "active":
        andParts.push({
          isActive: true,
          stock: { not: 0 },
          OR: [{ minStock: { lte: 0 } }, { stock: { gte: f.minStock } }],
        });
        break;
      default:
        break;
    }
  }

  const where: Prisma.ProductWhereInput =
    andParts.length === 0 ? {} : andParts.length === 1 ? andParts[0]! : { AND: andParts };

  const rawRows = await prisma.product.findMany({
    where,
    orderBy: [{ name: "asc" }],
    select: productTableListSelect,
  });

  type ProductRowRaw = (typeof rawRows)[number];

  const rows: ProductTableRow[] = (rawRows as unknown as ProductRowRaw[]).map((p) => ({
    id: p.id,
    name: p.name,
    sku: p.sku,
    barcode: p.barcode,
    brand: p.brand,
    category: p.category.categoryName,
    typeProductId: p.typeProduct.id,
    typeName: displayLabelForTypeProductName(p.typeProduct.nameTypeProduct),
    stock: p.stock,
    minStock: p.minStock,
    isActive: p.isActive !== false,
    location: p.location,
    priceExcludingTax: Number(p.priceExcludingTax),
    profitMarginPercent:
      p.profitMarginPercent === null || p.profitMarginPercent === undefined
        ? null
        : Number(p.profitMarginPercent),
    oemReference: p.oemReference,
  }));

  return rows;
}

export type ProductViewDetail = {
  id: number;
  name: string;
  sku: string | null;
  barcode: string | null;
  oemReference: string | null;
  brand: string | null;
  categoryId: number;
  category: string;
  typeProductId: number;
  typeName: string;
  stock: number;
  minStock: number;
  location: string | null;
  priceExcludingTax: number;
  priceWithTaxIncluded: number;
  costPrice: number;
  profitMarginPercent: number | null;
  taxRate: number;
  isService: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  attributes: unknown;
};

const productViewSelect = {
  id: true,
  name: true,
  sku: true,
  barcode: true,
  oemReference: true,
  brand: true,
  categoryId: true,
  category: { select: { categoryName: true } },
  typeProduct: { select: { id: true, nameTypeProduct: true } },
  stock: true,
  minStock: true,
  location: true,
  priceExcludingTax: true,
  costPrice: true,
  profitMarginPercent: true,
  taxRate: true,
  isService: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  attributes: true,
} satisfies Prisma.ProductSelect;

export async function getProductForView(routeId: string): Promise<ProductViewDetail | null> {
  const id = parseProductRouteId(routeId);
  if (id === null) return null;

  const p = await prisma.product.findUnique({
    where: { id },
    select: productViewSelect,
  });

  if (!p) return null;

  type Raw = {
    id: number;
    name: string;
    sku: string | null;
    barcode: string | null;
    oemReference: string | null;
    brand: string | null;
    categoryId: number;
    category: { categoryName: string };
    typeProduct: { id: number; nameTypeProduct: string };
    stock: number;
    minStock: number;
    location: string | null;
    priceExcludingTax: Prisma.Decimal;
    costPrice: Prisma.Decimal;
    profitMarginPercent: Prisma.Decimal | null;
    taxRate: Prisma.Decimal;
    isService: boolean;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    attributes: unknown;
  };

  const row = p as unknown as Raw;
  const priceEx = new Decimal(row.priceExcludingTax.toString());
  const taxR = new Decimal(row.taxRate.toString());

  return {
    id: row.id,
    name: row.name,
    sku: row.sku,
    barcode: row.barcode,
    oemReference: row.oemReference,
    brand: row.brand,
    categoryId: row.categoryId,
    category: row.category.categoryName,
    typeProductId: row.typeProduct.id,
    typeName: displayLabelForTypeProductName(row.typeProduct.nameTypeProduct),
    stock: row.stock,
    minStock: row.minStock,
    location: row.location,
    priceExcludingTax: Number(priceEx.toString()),
    priceWithTaxIncluded: priceWithTaxIncludedFromRate(priceEx, taxR),
    costPrice: Number(row.costPrice.toString()),
    profitMarginPercent:
      row.profitMarginPercent === null || row.profitMarginPercent === undefined
        ? null
        : Number(row.profitMarginPercent.toString()),
    taxRate: Number(taxR.toString()),
    isService: row.isService,
    isActive: row.isActive !== false,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    attributes: row.attributes,
  };
}

export async function listDistinctBrands(): Promise<string[]> {
  const rows = await prisma.product.findMany({
    where: { brand: { not: null } },
    distinct: ["brand"],
    select: { brand: true },
    orderBy: { brand: "asc" },
  });

  return rows.map((r) => r.brand).filter((b): b is string => Boolean(b));
}

export async function createProduct(params: {
  name: string;
  sku?: string;
  barcode?: string;
  brand?: string;
  oemReference?: string;
  categoryId: number;
  typeProductId: number;
  priceExcludingTax: string;
  costPrice: string;
  stock: number;
  minStock: number;
  attributes?: unknown;
  isService?: boolean;
  /** Almacén / pasillo (opcional). */
  location?: string | null;
  isActive?: boolean;
  /** IVA sobre precio (ej. 0.15). Si no se envía, usa el default del modelo. */
  taxRate?: number;
}) {
  const name = params.name.trim();
  const sku = params.sku?.trim() || undefined;
  const barcode = params.barcode?.trim() || undefined;
  const brand = params.brand?.trim() || undefined;
  const oemReference = params.oemReference?.trim() || undefined;
  const isService = params.isService ?? false;

  if (!name) throw new Error("El nombre del producto es obligatorio.");
  if (!Number.isFinite(params.categoryId) || params.categoryId < 1) {
    throw new Error("La categoría es obligatoria.");
  }
  if (!Number.isFinite(params.typeProductId) || params.typeProductId < 1) {
    throw new Error("El tipo de artículo es obligatorio.");
  }

  const td = await prisma.typeProduct.findUnique({
    where: { id: params.typeProductId },
    select: { id: true, categoryId: true },
  });
  if (!td || td.categoryId !== params.categoryId) {
    throw new Error("El tipo de artículo no corresponde a la categoría seleccionada.");
  }

  const priceStr = params.priceExcludingTax.trim() || "0";
  const costStr = params.costPrice.trim() || "0";
  const priceExcludingTax = new Prisma.Decimal(priceStr);
  if (Number(priceExcludingTax.toString()) < 0)
    throw new Error("El precio no puede ser negativo.");

  const costPrice = new Prisma.Decimal(costStr);
  if (Number(costPrice.toString()) < 0) throw new Error("El costo no puede ser negativo.");

  const baseAttrs =
    typeof params.attributes === "object" && params.attributes !== null && !Array.isArray(params.attributes)
      ? (params.attributes as Record<string, unknown>)
      : {};
  const attributesJson = baseAttrs as Prisma.InputJsonValue;

  const loc =
    params.location !== undefined && params.location !== null
      ? String(params.location).trim() || null
      : undefined;

  const data: Prisma.ProductCreateInput = {
    name,
    ...(sku ? { sku } : {}),
    ...(brand ? { brand } : {}),
    ...(oemReference ? { oemReference } : {}),
    typeProduct: { connect: { id: params.typeProductId } },
    category: { connect: { id: params.categoryId } },
    priceExcludingTax,
    costPrice,
    profitMarginPercent: profitMarginPercentDecimal(priceExcludingTax, costPrice),
    stock: params.stock,
    minStock: params.minStock,
    isService,
    isActive: params.isActive ?? true,
    attributes: attributesJson,
    ...(barcode ? { barcode } : {}),
    ...(loc !== undefined ? { location: loc } : {}),
    ...(params.taxRate !== undefined && Number.isFinite(params.taxRate)
      ? { taxRate: new Prisma.Decimal(String(params.taxRate)) }
      : {}),
  };

  return prisma.product.create({
    data,
    select: { id: true, name: true },
  });
}

export async function updateProduct(params: {
  id: number;
  name: string;
  sku?: string;
  barcode?: string;
  brand?: string;
  oemReference?: string;
  categoryId: number;
  typeProductId: number;
  priceExcludingTax: string;
  costPrice: string;
  stock: number;
  minStock: number;
  location?: string;
  attributes?: unknown;
  isService?: boolean;
  isActive?: boolean;
}) {
  const name = params.name.trim();
  const sku = params.sku?.trim() || undefined;
  const barcode = params.barcode?.trim() || undefined;
  const brand = params.brand?.trim() || undefined;
  const oemReference = params.oemReference?.trim() || undefined;
  const location = params.location?.trim() || undefined;
  const isService = params.isService ?? false;
  const isActive = params.isActive ?? true;

  if (!name) throw new Error("El nombre del producto es obligatorio.");
  if (!Number.isFinite(params.categoryId) || params.categoryId < 1) {
    throw new Error("La categoría es obligatoria.");
  }
  if (!Number.isFinite(params.typeProductId) || params.typeProductId < 1) {
    throw new Error("El tipo de artículo es obligatorio.");
  }

  const td = await prisma.typeProduct.findUnique({
    where: { id: params.typeProductId },
    select: { id: true, categoryId: true },
  });
  if (!td || td.categoryId !== params.categoryId) {
    throw new Error("El tipo de artículo no corresponde a la categoría seleccionada.");
  }

  const priceStr = params.priceExcludingTax.trim() || "0";
  const costStr = params.costPrice.trim() || "0";
  const priceExcludingTax = new Prisma.Decimal(priceStr);
  if (Number(priceExcludingTax.toString()) < 0)
    throw new Error("El precio no puede ser negativo.");

  const costPrice = new Prisma.Decimal(costStr);
  if (Number(costPrice.toString()) < 0) throw new Error("El costo no puede ser negativo.");

  const baseAttrs =
    typeof params.attributes === "object" && params.attributes !== null && !Array.isArray(params.attributes)
      ? (params.attributes as Record<string, unknown>)
      : {};
  const attributesJson = baseAttrs as Prisma.InputJsonValue;

  try {
    return await prisma.product.update({
      where: { id: params.id },
      data: {
        name,
        sku: sku ?? null,
        barcode: barcode ?? null,
        brand: brand ?? null,
        oemReference: oemReference ?? null,
        location: location ? location : null,
        typeProduct: { connect: { id: params.typeProductId } },
        category: { connect: { id: params.categoryId } },
        priceExcludingTax,
        costPrice,
        profitMarginPercent: profitMarginPercentDecimal(priceExcludingTax, costPrice),
        stock: params.stock,
        minStock: params.minStock,
        isService,
        isActive,
        attributes: attributesJson,
      },
      select: { id: true, name: true },
    });
  } catch (e) {
    if (e && typeof e === "object" && "code" in e && (e as { code: string }).code === "P2002") {
      throw new Error("Ya existe otro producto con ese SKU o código de barras.");
    }
    throw e;
  }
}

/** Actualiza solo `priceExcludingTax` desde el listado (modal «Cambiar PVP»). */
export async function updateProductPriceExcludingTaxByRouteId(
  routeId: string,
  priceExcludingTax: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const id = parseProductRouteId(routeId);
  if (id === null) return { ok: false, error: "ID de producto no válido." };

  const priceStr = priceExcludingTax.trim() || "0";
  let price: Prisma.Decimal;
  try {
    price = new Prisma.Decimal(priceStr.replace(",", "."));
  } catch {
    return { ok: false, error: "El precio no es un número válido." };
  }
  if (Number(price.toString()) < 0) {
    return { ok: false, error: "El precio no puede ser negativo." };
  }

  try {
    const row = await prisma.product.findUnique({
      where: { id },
      select: { id: true, costPrice: true },
    });
    if (!row) return { ok: false, error: "Producto no encontrado." };

    await prisma.product.update({
      where: { id },
      data: {
        priceExcludingTax: price,
        profitMarginPercent: profitMarginPercentDecimal(price, row.costPrice),
      },
    });
    return { ok: true };
  } catch {
    return { ok: false, error: "No se pudo actualizar el precio." };
  }
}

/** Actualiza solo `stock` desde el listado (modal «Ajuste de stock»). */
export async function updateProductStockByRouteId(
  routeId: string,
  stockInput: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const id = parseProductRouteId(routeId);
  if (id === null) return { ok: false, error: "ID de producto no válido." };

  const trimmed = stockInput.trim().replace(",", ".");
  if (trimmed === "" || trimmed === "-" || trimmed === ".") {
    return { ok: false, error: "Indica una cantidad de stock válida." };
  }
  const n = Number(trimmed);
  if (!Number.isFinite(n) || n < 0) {
    return { ok: false, error: "El stock debe ser un número mayor o igual a 0." };
  }
  const stock = Math.floor(n);

  try {
    const updated = await prisma.product.updateMany({
      where: { id },
      data: { stock },
    });
    if (updated.count === 0) return { ok: false, error: "Producto no encontrado." };
    return { ok: true };
  } catch {
    return { ok: false, error: "No se pudo actualizar el stock." };
  }
}

export async function deleteProductByRouteId(
  routeId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const id = parseProductRouteId(routeId);
  if (id === null) return { ok: false, error: "ID de producto no válido." };

  const lines = await prisma.orderItem.count({ where: { productId: id } });
  if (lines > 0) {
    return {
      ok: false,
      error:
        "No se puede eliminar: el producto aparece en pedidos. Quita o sustituye esas líneas antes.",
    };
  }

  try {
    await prisma.product.delete({ where: { id } });
    return { ok: true };
  } catch {
    return { ok: false, error: "No se pudo eliminar el producto. Inténtalo de nuevo." };
  }
}
