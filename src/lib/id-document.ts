import { IdKind } from "@prisma/client";

/** Longitudes esperadas (Ecuador): cédula persona natural 10, RUC 13 */
export const ID_KIND_LENGTH: Record<IdKind, number> = {
  Cedula: 10,
  Ruc: 13,
};

export function normalizeIdDigits(input: string): string {
  return input.replace(/\D/g, "");
}

export function validateIdDocument(
  kind: IdKind,
  raw: string,
): { ok: true; normalized: string } | { ok: false; error: string } {
  const normalized = normalizeIdDigits(raw);
  const expected = ID_KIND_LENGTH[kind];

  if (normalized.length !== expected) {
    const label = kind === IdKind.Cedula ? "cédula" : "RUC";
    return {
      ok: false,
      error: `${label}: debe tener exactamente ${expected} dígitos (ingresaste ${normalized.length}).`,
    };
  }

  return { ok: true, normalized };
}
