import { ProductType } from "@prisma/client";

export const PRODUCT_TYPE_LABEL: Record<ProductType, string> = {
  LUBRICANT: "Lubricante",
  FILTER: "Filtro",
  SPARK_PLUG: "Bujía",
  HARDWARE: "Herraje / perno",
  ELECTRICAL: "Eléctrico",
  CHEMICAL: "Químico",
  SERVICE: "Servicio",
  GENERAL_PART: "Repuesto general",
};

export const PRODUCT_TYPE_SELECT_OPTIONS: { value: ProductType; label: string }[] = (
  Object.entries(PRODUCT_TYPE_LABEL) as [ProductType, string][]
).map(([value, label]) => ({ value, label }));
