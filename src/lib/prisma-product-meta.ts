import { prisma } from "@/lib/prisma";

/**
 * Evita PrismaClientValidationError cuando el client generado no coincide con el schema
 * (p. ej. dev sin `prisma generate` tras añadir columnas).
 */
export function prismaProductModelHasField(fieldName: string): boolean {
  try {
    type DmmfField = { name: string };
    type DmmfModel = { name: string; fields?: DmmfField[] };
    type DmmfLike = {
      datamodel?: {
        models?: DmmfModel[];
      };
    };

    const dmmf = (prisma as unknown as { _dmmf?: DmmfLike })._dmmf;
    const models = dmmf?.datamodel?.models ?? [];
    const productModel = models.find((m) => m.name === "Product");
    const fields = productModel?.fields ?? [];
    return fields.some((f) => f.name === fieldName);
  } catch {
    return false;
  }
}

export const PRODUCT_HAS_BARCODE_FIELD = prismaProductModelHasField("barcode");
export const PRODUCT_HAS_IS_ACTIVE_FIELD = prismaProductModelHasField("isActive");
