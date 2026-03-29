import { CarModelMaster, FilterRole } from "@prisma/client";

import { CATEGORY_LABEL_ES } from "@/lib/product-catalog-seed-data";
import { prisma } from "@/lib/prisma";
import { PRODUCT_HAS_IS_ACTIVE_FIELD } from "@/lib/prisma-product-meta";
import { priceWithTaxIncludedFromRate } from "@/lib/vat";

export type FilterAlternativeRow = {
  id: number;
  name: string;
  sku: string | null;
  brand: string | null;
  oemReference: string | null;
  stock: number;
  priceExcludingTax: string;
  priceWithTaxIncluded: number;
};

const FILTER_ROLES = new Set<FilterRole>([
  FilterRole.Oil,
  FilterRole.Air,
  FilterRole.Cabin,
  FilterRole.Fuel,
]);

function catalogOemForFilterRole(
  model: CarModelMaster,
  role: FilterRole,
): string | null {
  switch (role) {
    case FilterRole.Oil:
      return model.oilFilterOemReference?.trim() ?? null;
    case FilterRole.Air:
      return model.airFilterReference?.trim() ?? null;
    case FilterRole.Cabin:
      return model.cabinFilterReference?.trim() ?? null;
    case FilterRole.Fuel:
      return model.fuelFilterReference?.trim() ?? null;
    default:
      return null;
  }
}

/**
 * Cruce: CarModelMaster (OEM por tipo de filtro) → productos en categoría Filtros (cualquier subtipo de filtro), filterRole + misma oemReference, stock > 0.
 * Precio mostrado con IVA según product.taxRate.
 */
export async function getFilterAlternativesForVehicleByFilterRole(
  vehicleId: string,
  filterRole: FilterRole,
): Promise<{ ok: true; items: FilterAlternativeRow[] } | { ok: false; reason: string }> {
  if (!FILTER_ROLES.has(filterRole)) {
    return { ok: false, reason: "Rol de filtro inválido." };
  }

  const vehicle = await prisma.vehicle.findUnique({
    where: { id: vehicleId },
    include: { modelMaster: true },
  });

  if (!vehicle) {
    return { ok: false, reason: "Vehículo no encontrado." };
  }

  const { modelMaster } = vehicle;
  const oemRef = catalogOemForFilterRole(modelMaster, filterRole);
  const engineCode = modelMaster.engineCode?.trim() ?? null;

  const jsonRole = String(filterRole).toUpperCase(); // p.ej. "Oil" -> "OIL" (según migración)

  const getFilterSpecs = (
    attributes: unknown,
  ): { role?: string; engineCode?: string } => {
    if (!attributes || typeof attributes !== "object") return {};
    const root = attributes as Record<string, unknown>;

    // 1) Nuevo estándar (flat)
    const roleFromFlat =
      typeof root["filterCategory"] === "string" ? root["filterCategory"] : undefined;
    const engineCodeFromFlat =
      typeof root["oemCode"] === "string" ? root["oemCode"] : undefined;

    // 2) Formato legacy migrado (nested)
    const filterSpecs = root["filter_specs"];
    const fs =
      filterSpecs && typeof filterSpecs === "object"
        ? (filterSpecs as Record<string, unknown>)
        : undefined;
    const roleFromLegacy = fs && typeof fs["role"] === "string" ? fs["role"] : undefined;
    const engineCodeFromLegacy =
      fs && typeof fs["engineCode"] === "string" ? fs["engineCode"] : undefined;

    const role = roleFromFlat ?? roleFromLegacy;
    const engineCodeValue = engineCodeFromFlat ?? engineCodeFromLegacy;

    return {
      role: typeof role === "string" ? role.toUpperCase() : undefined,
      engineCode: engineCodeValue && typeof engineCodeValue === "string" ? engineCodeValue : undefined,
    };
  };

  const baseWhere = {
    stock: { gt: 0 },
    typeProduct: {
      category: { categoryName: CATEGORY_LABEL_ES.filtros },
    },
    ...(PRODUCT_HAS_IS_ACTIVE_FIELD ? { isActive: true } : {}),
  };

  const products = await prisma.product.findMany({
    where: oemRef ? { ...baseWhere, oemReference: oemRef } : baseWhere,
    orderBy: [{ brand: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      sku: true,
      brand: true,
      oemReference: true,
      stock: true,
      priceExcludingTax: true,
      taxRate: true,
      attributes: true,
    },
  });

  const filtered = products.filter((p) => {
    const fs = getFilterSpecs(p.attributes);
    if (fs.role !== jsonRole) return false;
    if (!oemRef && engineCode) {
      return fs.engineCode === engineCode;
    }
    return true;
  });

  const items: FilterAlternativeRow[] = filtered.map((p) => ({
    id: p.id,
    name: p.name,
    sku: p.sku,
    brand: p.brand,
    oemReference: p.oemReference,
    stock: p.stock,
    priceExcludingTax: p.priceExcludingTax.toString(),
    priceWithTaxIncluded: priceWithTaxIncludedFromRate(p.priceExcludingTax, p.taxRate),
  }));

  return { ok: true, items };
}

export async function getOilFilterAlternativesForVehicle(
  vehicleId: string,
): Promise<{ ok: true; items: FilterAlternativeRow[] } | { ok: false; reason: string }> {
  return getFilterAlternativesForVehicleByFilterRole(vehicleId, FilterRole.Oil);
}
