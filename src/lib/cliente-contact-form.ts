import { IdKind } from "@prisma/client";

import { normalizeIdDigits } from "@/lib/id-document";

export const EC_PHONE_PREFIX = "09";
export const EC_PHONE_SUFFIX_LEN = 8;

export const CUSTOMER_TYPE_OPTIONS = [
  { value: "Local", label: "Local" },
  { value: "Frecuente", label: "Frecuente" },
  { value: "Corporativo", label: "Corporativo" },
  { value: "Mayorista", label: "Mayorista" },
  { value: "Nuevo", label: "Nuevo" },
] as const;

export function parseFormIdKind(v: string): IdKind | null {
  if (v === "Cedula") return IdKind.Cedula;
  if (v === "Ruc") return IdKind.Ruc;
  return null;
}

export function isCompleteEcuadorMobileSuffix(s: string): boolean {
  return /^\d{8}$/.test(s);
}

export function ecuadorMobilePhoneFromSuffix(suffix: string): string {
  return `${EC_PHONE_PREFIX}${suffix}`;
}

/** Interpreta teléfonos guardados como 09xxxxxxxx o +5939xxxxxxxx (seed / legado). */
export function phoneSuffixFromStored(stored: string): string {
  const d = normalizeIdDigits(stored);
  if (new RegExp(`^${EC_PHONE_PREFIX}\\d{8}$`).test(d)) return d.slice(EC_PHONE_PREFIX.length);
  const intl = d.match(/^5939(\d{8})$/);
  if (intl) return intl[1]!;
  if (d.length >= 8) return d.slice(-8);
  return "";
}

export function isPlausibleEmail(s: string): boolean {
  const t = s.trim();
  if (!t) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t);
}
