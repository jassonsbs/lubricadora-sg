import type { ProductType } from "@prisma/client";

import { PRODUCT_TYPE_LABEL } from "@/lib/product-ui";

/** Filas para `ProductTypeDefinition` (etiqueta = `PRODUCT_TYPE_LABEL`). */
export const PRODUCT_TYPE_DEFINITION_ROWS: Array<{
  code: ProductType;
  labelEs: string;
  sortOrder: number;
}> = (
  [
    "LUBRICANT",
    "FILTER",
    "SPARK_PLUG",
    "HARDWARE",
    "ELECTRICAL",
    "CHEMICAL",
    "SERVICE",
    "GENERAL_PART",
  ] as const satisfies readonly ProductType[]
).map((code, i) => ({
  code,
  labelEs: PRODUCT_TYPE_LABEL[code],
  sortOrder: (i + 1) * 10,
}));

/**
 * Códigos de categoría (coinciden con `ProductCategory.code` en BD y subtipos del formulario).
 */
export const PRODUCT_CATEGORY_CODES = [
  "LUBRICANTES",
  "FILTROS",
  "PERNOS",
  "ADDITIVE_CHEMICAL",
  "SPARE_PART",
  "ELECTRICO",
  "CLEANING",
  "SERVICE",
  "GENERAL",
] as const;

export type ProductCategoryCode = (typeof PRODUCT_CATEGORY_CODES)[number];

/** Etiquetas UI y filas de `ProductCategory`. */
export const PRODUCT_CATEGORY_LABELS: Record<ProductCategoryCode, string> = {
  GENERAL: "General",
  LUBRICANTES: "Lubricantes",
  FILTROS: "Filtros",
  PERNOS: "Pernos y fijaciones",
  ADDITIVE_CHEMICAL: "Aditivos",
  SPARE_PART: "Repuestos",
  ELECTRICO: "Eléctrico",
  CLEANING: "Limpieza",
  SERVICE: "Servicio",
};

/** Orden en listas (menor primero). */
export const PRODUCT_CATEGORY_SORT: Record<ProductCategoryCode, number> = {
  LUBRICANTES: 10,
  FILTROS: 20,
  PERNOS: 30,
  ADDITIVE_CHEMICAL: 40,
  SPARE_PART: 50,
  ELECTRICO: 55,
  CLEANING: 60,
  SERVICE: 70,
  GENERAL: 5,
};

/** Tipos Prisma permitidos por categoría (tabla `CategoryAllowedType`). */
export const CATEGORY_ALLOWED_TYPES: Record<ProductCategoryCode, ProductType[]> = {
  LUBRICANTES: ["LUBRICANT", "GENERAL_PART"],
  FILTROS: ["FILTER", "GENERAL_PART"],
  PERNOS: ["HARDWARE", "GENERAL_PART"],
  ADDITIVE_CHEMICAL: ["CHEMICAL"],
  SPARE_PART: ["GENERAL_PART", "SPARK_PLUG"],
  ELECTRICO: ["ELECTRICAL", "GENERAL_PART"],
  CLEANING: ["GENERAL_PART", "CHEMICAL"],
  SERVICE: ["SERVICE"],
  GENERAL: [
    "LUBRICANT",
    "FILTER",
    "SPARK_PLUG",
    "HARDWARE",
    "ELECTRICAL",
    "CHEMICAL",
    "SERVICE",
    "GENERAL_PART",
  ],
};

type SubtypeSeed = {
  categoryCode: ProductCategoryCode;
  labelEs: string;
  productType: ProductType;
  sortOrder: number;
};

function subtypesForCategory(
  categoryCode: ProductCategoryCode,
  pairs: Array<{ labelEs: string; productType: ProductType }>,
): SubtypeSeed[] {
  return pairs.map((p, i) => ({
    categoryCode,
    labelEs: p.labelEs,
    productType: p.productType,
    sortOrder: (i + 1) * 10,
  }));
}

/** Filas para `ProductCatalogSubtype` (subtipos ligados a categoría). */
export const PRODUCT_CATALOG_SUBTYPE_ROWS: SubtypeSeed[] = [
  ...subtypesForCategory("GENERAL", [{ labelEs: "Sin clasificar", productType: "GENERAL_PART" }]),
  ...subtypesForCategory("LUBRICANTES", [
    { labelEs: "Motor Sintético", productType: "LUBRICANT" },
    { labelEs: "Motor Semisintético", productType: "LUBRICANT" },
    { labelEs: "Motor Mineral", productType: "LUBRICANT" },
    { labelEs: "Motor Diesel", productType: "LUBRICANT" },
    { labelEs: "Caja (Manual / Valvulina)", productType: "LUBRICANT" },
    { labelEs: "Transmisión (Automática / ATF)", productType: "LUBRICANT" },
    { labelEs: "Corona (Diferencial)", productType: "LUBRICANT" },
    { labelEs: "Dirección (Hidráulico)", productType: "LUBRICANT" },
    { labelEs: "Grasa (Chasis / Rodamientos)", productType: "LUBRICANT" },
  ]),
  ...subtypesForCategory("FILTROS", [
    { labelEs: "Filtro de Aceite (Blindado/Sellado)", productType: "FILTER" },
    { labelEs: "Filtro de Aceite (Elemento/Cartucho)", productType: "FILTER" },
    { labelEs: "Filtro de Aire (Motor)", productType: "FILTER" },
    { labelEs: "Filtro de Aire (Cabina/AC)", productType: "FILTER" },
    { labelEs: "Filtro de Combustible (Gasolina)", productType: "FILTER" },
    { labelEs: "Filtro de Combustible (Diesel/Trampa)", productType: "FILTER" },
  ]),
  ...subtypesForCategory("ADDITIVE_CHEMICAL", [
    { labelEs: "Limpiador de Inyectores", productType: "CHEMICAL" },
    { labelEs: "Limpiador Interno (Engine Flush)", productType: "CHEMICAL" },
    { labelEs: "Refrigerante / Anticongelante (G11, G12, G13)", productType: "CHEMICAL" },
    { labelEs: "Líquido de Frenos (DOT 3, DOT 4)", productType: "CHEMICAL" },
    { labelEs: "Limpia Parabrisas (Concentrado)", productType: "CHEMICAL" },
    { labelEs: "Limpia Carburadores / Cuerpo de Aceleración", productType: "CHEMICAL" },
    { labelEs: "Aflojatodo / Penetrante", productType: "CHEMICAL" },
  ]),
  ...subtypesForCategory("PERNOS", [
    { labelEs: "Perno de Cárter (Tapón de Aceite)", productType: "HARDWARE" },
    { labelEs: "Arandela de Cobre", productType: "HARDWARE" },
    { labelEs: "Arandela de Aluminio / Goma", productType: "HARDWARE" },
    { labelEs: "Pernos de Llanta", productType: "HARDWARE" },
    { labelEs: "Abrazaderas Metálicas", productType: "HARDWARE" },
    { labelEs: "Tornillería General", productType: "HARDWARE" },
  ]),
  ...subtypesForCategory("SPARE_PART", [
    { labelEs: "Bujías (Cobre, Iridium, Platino)", productType: "SPARK_PLUG" },
    { labelEs: "Pastillas de Freno", productType: "GENERAL_PART" },
    { labelEs: "Bandas / Correas (Alternador/AC)", productType: "GENERAL_PART" },
  ]),
  ...subtypesForCategory("ELECTRICO", [
    { labelEs: "Focos / Iluminación (H1, H4, H7, LED)", productType: "ELECTRICAL" },
    { labelEs: "Fusibles Automotrices", productType: "ELECTRICAL" },
    { labelEs: "Relés y conmutación (12V)", productType: "ELECTRICAL" },
    { labelEs: "Baterías", productType: "ELECTRICAL" },
    { labelEs: "Bornes de Batería", productType: "ELECTRICAL" },
    { labelEs: "Cables y arnés eléctrico", productType: "ELECTRICAL" },
    { labelEs: "Alternador / motor de arranque", productType: "ELECTRICAL" },
    { labelEs: "Sensores eléctricos", productType: "ELECTRICAL" },
  ]),
  ...subtypesForCategory("CLEANING", [
    { labelEs: "Shampoo para Carrocería", productType: "CHEMICAL" },
    { labelEs: "Cera (Líquida o Pasta)", productType: "CHEMICAL" },
    { labelEs: "Abrillantador de Llantas / Tableros", productType: "CHEMICAL" },
    { labelEs: "Ambientadores", productType: "CHEMICAL" },
    { labelEs: "Plumillas Limpiaparabrisas", productType: "GENERAL_PART" },
    { labelEs: "Paños de Microfibra", productType: "GENERAL_PART" },
  ]),
  ...subtypesForCategory("SERVICE", [
    { labelEs: "Mano de Obra Cambio Aceite", productType: "SERVICE" },
    { labelEs: "Lavado Express (Solo Exterior)", productType: "SERVICE" },
    { labelEs: "Lavado Completo (Chasis, Motor y Carrocería)", productType: "SERVICE" },
    { labelEs: "Engrase General de Chasis", productType: "SERVICE" },
    { labelEs: "Limpieza de Inyectores (Laboratorio)", productType: "SERVICE" },
    { labelEs: "ABC de Frenos", productType: "SERVICE" },
    { labelEs: "Chequeo Preventivo 10 Puntos", productType: "SERVICE" },
  ]),
];
