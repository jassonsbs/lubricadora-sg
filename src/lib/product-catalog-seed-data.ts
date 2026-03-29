/**
 * `categoryName` en español y tipos por categoría → tabla `TypeProduct` (`name_type_product`, `position`).
 * Alineado con `docs/GUIA_LOCAL_CATEGORIA_TIPO.md` (§0 un tipo; §1–8 por rubro).
 */
export const CATEGORY_LABEL_ES = {
  general: "General",
  lubricantes: "Lubricantes",
  filtros: "Filtros",
  pernosYFijaciones: "Pernos y Tornillería",
  aditivos: "Aditivos y Químicos",
  repuestos: "Repuestos",
  electrico: "Eléctrico",
  limpieza: "Limpieza",
  servicio: "Servicio",
} as const;

export type CategoryLabelEs = (typeof CATEGORY_LABEL_ES)[keyof typeof CATEGORY_LABEL_ES];

/** §1 Lubricantes. */
export const GUIDE_TYPE_NAMES_LUBRICANTES = [
  "Motor Sintético",
  "Motor Semisintético",
  "Motor Mineral",
  "Motor Diesel",
  "Caja (Manual/Valvulina)",
  "Transmisión (Automatica/7ATF)",
  "Corona (Diferencial)",
  "Dirección (Hidráulico)",
  "Grasa (Chasis / Rodamientos)",
] as const;

/** §2 Filtros. */
export const GUIDE_TYPE_NAMES_FILTROS = [
  "Filtro de Aceite (Blindado/Sellado)",
  "Filtro de Aceite (Elemento/Cartucho)",
  "Filtro de Aire (Motor)",
  "Filtro de Aire (Cabina/AC)",
  "Filtro de Combustible (Gasolina)",
  "Filtro de Combustible (Diesel/Trampa)",
] as const;

/** §3 Aditivos y Químicos (guía). */
export const GUIDE_TYPE_NAMES_ADITIVOS = [
  "Limpiador de Inyectores",
  "Limpiador Interno (Engine Flush)",
  "Refrigerante / Anticongelante (G11, G12, G13)",
  "Líquido de Frenos (DOT 3, DOT 4)",
  "Limpia Parabrisas (Concentrado)",
  "Limpia Carburadores / Cuerpo de Aceleración",
  "Aflojatodo / Penetrante",
] as const;

/** §4 Pernos y tornillería. */
export const GUIDE_TYPE_NAMES_PERNOS = [
  "Perno de Cárter (Tapón de Aceite)",
  "Arandela de Cobre",
  "Arandela de Aluminio / Goma",
  "Pernos de Llanta",
  "Abrazaderas Metálicas",
  "Tornillería General",
] as const;

/** §5 Repuestos (guía). */
export const GUIDE_TYPE_NAMES_REPUESTOS = [
  "Bujías (Cobre, Iridium, Platino)",
  "Pastillas de Freno",
  "Bandas / Correas (Alternador/AC)",
] as const;

/** §6 Eléctrico. */
export const GUIDE_TYPE_NAMES_ELECTRICO = [
  "Focos / Iluminación (H1, H4, H7, LED)",
  "Fusibles Automotrices",
  "Relés y conmutación (12V)",
  "Baterías",
  "Bornes de Batería",
  "Cables y arnés eléctrico",
  "Alternador / motor de arranque",
  "Sensores eléctricos",
] as const;

/** §7 Limpieza y varios. */
export const GUIDE_TYPE_NAMES_LIMPIEZA = [
  "Shampoo para Carrocería",
  "Cera (Líquida o Pasta)",
  "Abrillantador de Llantas / Tableros",
  "Ambientadores",
  "Plumillas Limpiaparabrisas",
  "Paños de Microfibra",
] as const;

/** §8 Servicio. */
export const GUIDE_TYPE_NAMES_SERVICIO = [
  "Mano de Obra Cambio Aceite",
  "Lavado Express (Solo Exterior)",
  "Lavado Completo (Chasis, Motor y Carrocería)",
  "Engrase General de Chasis",
  "Limpieza de Inyectores (Laboratorio)",
  "ABC de Frenos",
  "Chequeo Preventivo 10 Puntos",
] as const;

function typesWithSortOrder(names: readonly string[]) {
  return names.map((typeName, i) => ({ typeName, sortOrder: (i + 1) * 10 }));
}

/** §0 General: un solo tipo para surtido mixto sin rubro aún definido. */
export const GUIDE_TYPE_NAME_GENERAL = "General" as const;

export const PRODUCT_CATEGORY_ROWS: Array<{
  categoryName: CategoryLabelEs;
  sortOrder: number;
  productTypes: Array<{ typeName: string; sortOrder: number }>;
}> = [
  {
    categoryName: CATEGORY_LABEL_ES.general,
    sortOrder: 5,
    productTypes: typesWithSortOrder([GUIDE_TYPE_NAME_GENERAL]),
  },
  {
    categoryName: CATEGORY_LABEL_ES.lubricantes,
    sortOrder: 10,
    productTypes: typesWithSortOrder(GUIDE_TYPE_NAMES_LUBRICANTES),
  },
  {
    categoryName: CATEGORY_LABEL_ES.filtros,
    sortOrder: 20,
    productTypes: typesWithSortOrder(GUIDE_TYPE_NAMES_FILTROS),
  },
  {
    categoryName: CATEGORY_LABEL_ES.pernosYFijaciones,
    sortOrder: 30,
    productTypes: typesWithSortOrder(GUIDE_TYPE_NAMES_PERNOS),
  },
  {
    categoryName: CATEGORY_LABEL_ES.aditivos,
    sortOrder: 40,
    productTypes: typesWithSortOrder(GUIDE_TYPE_NAMES_ADITIVOS),
  },
  {
    categoryName: CATEGORY_LABEL_ES.repuestos,
    sortOrder: 50,
    productTypes: typesWithSortOrder(GUIDE_TYPE_NAMES_REPUESTOS),
  },
  {
    categoryName: CATEGORY_LABEL_ES.electrico,
    sortOrder: 55,
    productTypes: typesWithSortOrder(GUIDE_TYPE_NAMES_ELECTRICO),
  },
  {
    categoryName: CATEGORY_LABEL_ES.limpieza,
    sortOrder: 60,
    productTypes: typesWithSortOrder(GUIDE_TYPE_NAMES_LIMPIEZA),
  },
  {
    categoryName: CATEGORY_LABEL_ES.servicio,
    sortOrder: 70,
    productTypes: typesWithSortOrder(GUIDE_TYPE_NAMES_SERVICIO),
  },
];
