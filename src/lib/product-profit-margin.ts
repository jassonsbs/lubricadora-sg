import { Prisma } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";

/**
 * Margen sobre costo: ((PVP sin IVA − costo) / costo) × 100.
 * `null` si el costo es 0 o negativo (p. ej. servicios sin costo registrado).
 */
export function profitMarginPercentDecimal(
  priceExcludingTax: Decimal | Prisma.Decimal | string | number,
  costPrice: Decimal | Prisma.Decimal | string | number,
): Prisma.Decimal | null {
  const cost = new Decimal(costPrice.toString());
  if (cost.lte(0)) return null;
  const price = new Decimal(priceExcludingTax.toString());
  const pct = price.sub(cost).div(cost).mul(100);
  return new Prisma.Decimal(pct.toDecimalPlaces(4).toString());
}
