/**
 * Presentación legible de `Product.attributes` (JSON) en fichas y UI.
 */

const ATTR_LABELS_ES: Record<string, string> = {
  subtype: "Subtipo",
  viscosity: "Viscosidad",
  baseType: "Tipo de base",
  containerSize: "Presentación",
  useType: "Uso / aplicación",
  filterCategory: "Tipo de filtro",
  oemCode: "Código OEM",
  crossReference: "Referencia cruzada",
  compatibleBrands: "Marcas compatibles",
  size: "Medida",
  threadPitch: "Paso de rosca",
  length: "Longitud",
  grade: "Grado",
  headType: "Tipo de cabeza",
  function: "Función",
  application: "Aplicación",
  volume: "Volumen",
  compatibility: "Compatibilidad",
  position: "Posición",
  techSpecs: "Especificaciones",
  subSystem: "Subsistema",
  saleFormat: "Formato de venta",
  material: "Material",
  scent: "Aroma",
};

const TECH_CATEGORY_ES: Record<string, string> = {
  LUBRICANTS: "Lubricantes",
  Lubricantes: "Lubricantes",
  FILTERS: "Filtros",
  Filtros: "Filtros",
  HARDWARE: "Herraje / perno",
  PERNOS: "Pernos y Tornillería",
  Pernos: "Pernos y Tornillería",
  ADDITIVES_CHEMICALS: "Aditivos y Químicos",
  Aditivos: "Aditivos y Químicos",
  "Aditivos y Químicos": "Aditivos y Químicos",
  SPARE_PARTS: "Repuestos",
  ELECTRICAL: "Eléctrico",
  Eléctrico: "Eléctrico",
  CLEANING_ACCESSORIES: "Limpieza y accesorios",
};

function humanizeKey(key: string): string {
  const spaced = key.replace(/([A-Z])/g, " $1").replace(/_/g, " ");
  const t = spaced.trim();
  if (!t) return key;
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function formatAttrValue(val: unknown): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "string") return val.trim();
  if (typeof val === "number" && Number.isFinite(val)) return String(val);
  if (typeof val === "boolean") return val ? "Sí" : "No";
  if (Array.isArray(val)) {
    const parts = val
      .map((x) => (typeof x === "string" ? x.trim() : String(x)))
      .filter((s) => s.length > 0);
    return parts.join(", ");
  }
  if (typeof val === "object" && val !== null && "value" in val) {
    const o = val as { value?: unknown; unit?: unknown };
    const v = o.value;
    const u = o.unit;
    if (v !== undefined && v !== null) {
      const vs = typeof v === "string" ? v.trim() : String(v);
      const us = u !== undefined && u !== null ? String(u).trim() : "";
      return us ? `${vs} ${us}` : vs;
    }
  }
  return "";
}

export type CharacteristicRow = { label: string; value: string };

function pushRow(rows: CharacteristicRow[], key: string, val: unknown) {
  let value: string;
  if (key === "category" && typeof val === "string") {
    const t = val.trim();
    if (!t) return;
    value = TECH_CATEGORY_ES[t] ?? t;
  } else {
    value = formatAttrValue(val);
    if (!value) return;
  }

  const label =
    key === "category" ? "Familia técnica" : (ATTR_LABELS_ES[key] ?? humanizeKey(key));
  rows.push({ label, value });
}

function collectRowsFromObject(
  obj: Record<string, unknown>,
  rows: CharacteristicRow[],
  options: { skipKeys: Set<string> },
) {
  for (const [key, val] of Object.entries(obj)) {
    if (options.skipKeys.has(key)) continue;
    pushRow(rows, key, val);
  }
}

/**
 * Convierte `attributes` en filas etiquetadas para mostrar en tabla / lista.
 * Soporta el estándar `{ category, attributes }` y el objeto plano del alta (solo claves en raíz).
 */
export function getCharacteristicRows(attributes: unknown): CharacteristicRow[] {
  if (!attributes || typeof attributes !== "object" || Array.isArray(attributes)) {
    return [];
  }

  const root = attributes as Record<string, unknown>;
  const rows: CharacteristicRow[] = [];

  const nested = root.attributes;
  const useNested =
    nested !== null && typeof nested === "object" && !Array.isArray(nested);

  if (useNested) {
    const cat = root.category;
    if (typeof cat === "string" && cat.trim()) {
      rows.push({
        label: "Familia técnica",
        value: TECH_CATEGORY_ES[cat] ?? cat.trim(),
      });
    }
    collectRowsFromObject(nested as Record<string, unknown>, rows, {
      skipKeys: new Set(),
    });
    return rows;
  }

  collectRowsFromObject(root, rows, {
    skipKeys: new Set(["attributes"]),
  });

  rows.sort((a, b) => {
    if (a.label === "Familia técnica") return -1;
    if (b.label === "Familia técnica") return 1;
    return 0;
  });

  return rows;
}
