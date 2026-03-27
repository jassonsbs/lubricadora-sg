"use server";

import { Prisma, ProductType } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";

import { prisma } from "@/lib/prisma";
import { parseProductRouteId } from "@/lib/inventario-route-id";
import {
  PRODUCT_HAS_BARCODE_FIELD,
  PRODUCT_HAS_IS_ACTIVE_FIELD,
} from "@/lib/prisma-product-meta";
import { priceWithTaxIncludedFromRate } from "@/lib/vat";

export type ProductCatalogSubtypeOption = {
  id: number;
  labelEs: string;
  productType: ProductType;
};

export type ProductCategoryFormOption = {
  id: number;
  code: string;
  labelEs: string;
  subtypes: ProductCatalogSubtypeOption[];
};

export async function listProductCatalogForForm(): Promise<ProductCategoryFormOption[]> {
  const rows = await prisma.productCategory.findMany({
    where: { code: { not: "GENERAL" } },
    orderBy: { sortOrder: "asc" },
    include: {
      subtypes: { orderBy: { sortOrder: "asc" } },
    },
  });

  return rows.map((r) => ({
    id: r.id,
    code: r.code,
    labelEs: r.labelEs,
    subtypes: r.subtypes.map((s) => ({
      id: s.id,
      labelEs: s.labelEs,
      productType: s.productType,
    })),
  }));
}

export type ProductTableRow = {
  id: number;
  name: string;
  sku: string | null;
  barcode: string | null;
  brand: string | null;
  category: string;
  subtypeLabel: string;
  type: ProductType;
  stock: number;
  minStock: number;
  isActive: boolean;
  location: string | null;
  priceExcludingTax: number;
  oemReference: string | null;
};

export async function listProductsTable(params: {
  page: number;
  pageSize: number;
  search?: string;
  type?: ProductType | "ALL";
  category?: string;
}): Promise<{ rows: ProductTableRow[]; total: number }> {
  const page = Math.max(1, params.page);
  const pageSize = Math.min(100, Math.max(1, params.pageSize));
  const skip = (page - 1) * pageSize;

  const where: Prisma.ProductWhereInput = {};
  const q = params.search?.trim();
  if (q) {
    const mode = "insensitive" as const;
    const or: Prisma.ProductWhereInput[] = [
      { name: { contains: q, mode } },
      { sku: { contains: q, mode } },
      ...(PRODUCT_HAS_BARCODE_FIELD ? [{ barcode: { contains: q, mode } }] : []),
      { brand: { contains: q, mode } },
      { category: { labelEs: { contains: q, mode } } },
      { catalogSubtype: { labelEs: { contains: q, mode } } },
      { oemReference: { contains: q, mode } },
    ];
    where.OR = or;
  }
  if (params.type && params.type !== "ALL") {
    where.type = params.type;
  }
  const cat = params.category?.trim();
  if (cat) {
    where.category = { labelEs: { contains: cat, mode: "insensitive" } };
  }

  const [raw, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: [{ name: "asc" }],
      select: {
        id: true,
        name: true,
        sku: true,
        ...(PRODUCT_HAS_BARCODE_FIELD ? { barcode: true } : {}),
        brand: true,
        category: { select: { labelEs: true } },
        catalogSubtype: { select: { labelEs: true } },
        type: true,
        stock: true,
        minStock: true,
        ...(PRODUCT_HAS_IS_ACTIVE_FIELD ? { isActive: true } : {}),
        location: true,
        priceExcludingTax: true,
        oemReference: true,
      } as Prisma.ProductSelect,
    }),
    prisma.product.count({ where }),
  ]);

  type ProductRowRaw = {
    id: number;
    name: string;
    sku: string | null;
    barcode?: string | null;
    brand: string | null;
    category: { labelEs: string };
    catalogSubtype: { labelEs: string };
    type: ProductType;
    stock: number;
    minStock: number;
    isActive?: boolean;
    location: string | null;
    priceExcludingTax: Prisma.Decimal;
    oemReference: string | null;
  };

  const rows: ProductTableRow[] = (raw as unknown as ProductRowRaw[]).map((p) => ({
    id: p.id,
    name: p.name,
    sku: p.sku,
    barcode: p.barcode ?? null,
    brand: p.brand,
    category: p.category.labelEs,
    subtypeLabel: p.catalogSubtype.labelEs,
    type: p.type,
    stock: p.stock,
    minStock: p.minStock,
    isActive: p.isActive !== false,
    location: p.location,
    priceExcludingTax: Number(p.priceExcludingTax),
    oemReference: p.oemReference,
  }));

  return { rows, total };
}

export type ProductViewDetail = {
  id: number;
  name: string;
  sku: string | null;
  barcode: string | null;
  oemReference: string | null;
  brand: string | null;
  category: string;
  subtypeLabel: string;
  type: ProductType;
  stock: number;
  minStock: number;
  location: string | null;
  priceExcludingTax: number;
  priceWithTaxIncluded: number;
  costPrice: number;
  taxRate: number;
  isService: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  attributes: unknown;
};

export async function getProductForView(routeId: string): Promise<ProductViewDetail | null> {
  const id = parseProductRouteId(routeId);
  if (id === null) return null;

  const p = await prisma.product.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      sku: true,
      ...(PRODUCT_HAS_BARCODE_FIELD ? { barcode: true } : {}),
      oemReference: true,
      brand: true,
      category: { select: { labelEs: true } },
      catalogSubtype: { select: { labelEs: true } },
      type: true,
      stock: true,
      minStock: true,
      location: true,
      priceExcludingTax: true,
      costPrice: true,
      taxRate: true,
      isService: true,
      ...(PRODUCT_HAS_IS_ACTIVE_FIELD ? { isActive: true } : {}),
      createdAt: true,
      updatedAt: true,
      attributes: true,
    } as Prisma.ProductSelect,
  });

  if (!p) return null;

  type Raw = {
    id: number;
    name: string;
    sku: string | null;
    barcode?: string | null;
    oemReference: string | null;
    brand: string | null;
    category: { labelEs: string };
    catalogSubtype: { labelEs: string };
    type: ProductType;
    stock: number;
    minStock: number;
    location: string | null;
    priceExcludingTax: Prisma.Decimal;
    costPrice: Prisma.Decimal;
    taxRate: Prisma.Decimal;
    isService: boolean;
    isActive?: boolean;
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
    barcode: row.barcode ?? null,
    oemReference: row.oemReference,
    brand: row.brand,
    category: row.category.labelEs,
    subtypeLabel: row.catalogSubtype.labelEs,
    type: row.type,
    stock: row.stock,
    minStock: row.minStock,
    location: row.location,
    priceExcludingTax: Number(priceEx.toString()),
    priceWithTaxIncluded: priceWithTaxIncludedFromRate(priceEx, taxR),
    costPrice: Number(row.costPrice.toString()),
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
  categoryId: number;
  catalogSubtypeId: number;
  priceExcludingTax: string;
  costPrice: string;
  stock: number;
  minStock: number;
  attributes?: unknown;
  isService?: boolean;
}) {
  const name = params.name.trim();
  const sku = params.sku?.trim() || undefined;
  const barcode = params.barcode?.trim() || undefined;
  const brand = params.brand?.trim() || undefined;
  const isService = params.isService ?? false;

  if (!name) throw new Error("El nombre del producto es obligatorio.");
  if (!Number.isFinite(params.categoryId) || params.categoryId < 1) {
    throw new Error("La categoría es obligatoria.");
  }
  if (!Number.isFinite(params.catalogSubtypeId) || params.catalogSubtypeId < 1) {
    throw new Error("El subtipo es obligatorio.");
  }

  const sub = await prisma.productCatalogSubtype.findFirst({
    where: { id: params.catalogSubtypeId, categoryId: params.categoryId },
  });
  if (!sub) {
    throw new Error("El subtipo no corresponde a la categoría seleccionada.");
  }

  const allowed = await prisma.categoryAllowedType.findUnique({
    where: {
      categoryId_typeCode: {
        categoryId: params.categoryId,
        typeCode: sub.productType,
      },
    },
  });
  if (!allowed) {
    throw new Error("El tipo de producto no está permitido para la categoría seleccionada.");
  }

  const priceExcludingTax = new Prisma.Decimal(params.priceExcludingTax);
  if (Number(priceExcludingTax.toString()) < 0)
    throw new Error("El precio no puede ser negativo.");

  const costPrice = new Prisma.Decimal(params.costPrice);
  if (Number(costPrice.toString()) < 0) throw new Error("El costo no puede ser negativo.");

  const baseAttrs =
    typeof params.attributes === "object" && params.attributes !== null && !Array.isArray(params.attributes)
      ? (params.attributes as Record<string, unknown>)
      : {};
  const attributesMerged: Prisma.InputJsonValue = {
    ...baseAttrs,
    subtype: sub.labelEs,
  } as Prisma.InputJsonValue;

  const data: Prisma.ProductCreateInput = {
    name,
    ...(sku ? { sku } : {}),
    ...(brand ? { brand } : {}),
    type: sub.productType,
    category: { connect: { id: params.categoryId } },
    catalogSubtype: { connect: { id: sub.id } },
    priceExcludingTax,
    costPrice,
    stock: params.stock,
    // Se recibe desde el formulario (fallback: schema por default si no se envía)
    minStock: params.minStock,
    isService,
    attributes: attributesMerged,
    ...(PRODUCT_HAS_BARCODE_FIELD && barcode ? { barcode } : {}),
  };

  return prisma.product.create({
    data,
    select: { id: true, name: true },
  });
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
