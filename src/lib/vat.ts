import { Decimal } from "@prisma/client/runtime/library";

/** IVA Ecuador (referencia de negocio) */
export const VAT_RATE = 0.15;

export function priceWithVatIncluded(priceExcludingTax: Decimal): number {
  return priceExcludingTax.mul(1 + VAT_RATE).toDecimalPlaces(2).toNumber();
}

/** Precio con IVA usando el taxRate del producto (Decimal, ej. 0.15) */
export function priceWithTaxIncludedFromRate(
  priceExcludingTax: Decimal,
  taxRate: Decimal,
): number {
  const r = Number(taxRate.toString());
  return priceExcludingTax.mul(1 + r).toDecimalPlaces(2).toNumber();
}
