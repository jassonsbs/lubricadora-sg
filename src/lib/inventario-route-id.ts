/** Segmento de ruta `/inventario/[id]`: solo enteros positivos (PK autoincrement). */
export function parseProductRouteId(param: string): number | null {
  const t = param?.trim() ?? "";
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  if (!Number.isSafeInteger(n) || n < 1) return null;
  return n;
}
