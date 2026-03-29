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
    const error =
      kind === IdKind.Cedula
        ? `La cédula debe tener exactamente ${expected} dígitos.`
        : `El RUC debe tener exactamente ${expected} dígitos.`;
    return { ok: false, error };
  }

  if (kind === IdKind.Ruc && !normalized.endsWith("001")) {
    return {
      ok: false,
      error: "RUC: debe terminar en 001 (establecimiento matriz).",
    };
  }

  return { ok: true, normalized };
}
