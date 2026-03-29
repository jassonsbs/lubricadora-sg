/** Rango de años del catálogo: `yearEnd === null` significa “aún vigente / presente”. */
export function yearRangeLabel(yearStart: number | null, yearEnd: number | null): string {
  if (yearStart != null && yearEnd != null) return `${yearStart}–${yearEnd}`;
  if (yearStart != null && yearEnd == null) return `${yearStart}–presente`;
  if (yearStart == null && yearEnd != null) return `–${yearEnd}`;
  return "—";
}
