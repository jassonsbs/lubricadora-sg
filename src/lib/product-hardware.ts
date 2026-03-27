import type { Product } from "@prisma/client";

/**
 * Texto legible para fichas de inventario: rosca en mm y referencia en pulgadas.
 * Lee desde `Product.attributes` (jsonb).
 */
export function formatHardwareThread(product: Pick<Product, "attributes">): string {
  const parts: string[] = [];

  type AttributesLike = {
    size?: number | string;
    threadPitch?: number | string;
    length?: number | string;
    grade?: string;
    headType?: string;
    dimensions?: { length?: number; diameter?: number; unit?: string };
    thread?: {
      pitch?: number;
      designation?: string;
      nominalInch?: number;
      tpi?: number;
    };
  };

  const attrs = (product.attributes ?? {}) as unknown as AttributesLike;
  const size = attrs.size;
  const threadPitch = attrs.threadPitch;
  const length = attrs.length;
  const grade = attrs.grade;
  const headType = attrs.headType;

  const hasFlat =
    size != null || threadPitch != null || length != null || grade != null || headType != null;
  if (hasFlat) {
    if (size != null) parts.push(typeof size === "number" ? String(size) : size);
    if (threadPitch != null) {
      parts.push(`Pitch ${typeof threadPitch === "number" ? String(threadPitch) : threadPitch}`);
    }
    if (length != null) {
      if (typeof length === "number") parts.push(`${String(length)} mm`);
      else parts.push(`L ${length}`);
    }
    if (grade != null) parts.push(grade);
    if (headType != null) parts.push(headType);
    return parts.join(" · ") || "—";
  }

  const dimensions = attrs.dimensions;
  const thread = attrs.thread;
  const designation = thread?.designation;
  const pitch = thread?.pitch;
  const diameter = dimensions?.diameter;
  const nestedLength = dimensions?.length;
  const nominalInch = thread?.nominalInch;
  const tpi = thread?.tpi;

  if (typeof designation === "string" && designation.trim()) {
    parts.push(designation);
  } else if (diameter != null && pitch != null) {
    parts.push(`M${Number(diameter)}×${Number(pitch)}`);
  }

  if (nestedLength != null) {
    parts.push(`L ${Number(nestedLength)} mm`);
  }

  const inch: string[] = [];
  if (nominalInch != null) {
    inch.push(`Ø ${Number(nominalInch).toFixed(4)} in`);
  }
  if (tpi != null) {
    inch.push(`${Number(tpi).toFixed(2)} TPI`);
  }
  if (inch.length) {
    parts.push(`(${inch.join(", ")})`);
  }

  return parts.join(" · ") || "—";
}
