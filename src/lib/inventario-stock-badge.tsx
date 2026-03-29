import type { ReactNode } from "react";
import { AlertTriangle, Check, Minus, X } from "lucide-react";

export type StockBadgeKind = "active" | "out_of_stock" | "low_stock" | "inactive";

export type StockBadge = {
  kind: StockBadgeKind;
  label: string;
  title?: string;
};

/** Círculo con color de estado y glifo blanco al centro (mismo lenguaje visual en todos los badges). */
function StatusIconDot({
  bgClassName,
  children,
}: {
  bgClassName: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-grid size-3.5 shrink-0 place-items-center rounded-full leading-none text-white pointer-events-none ${bgClassName}`.trim()}
      aria-hidden
    >
      {children}
    </span>
  );
}

function BadgeLeadingIcon({ kind }: { kind: StockBadgeKind }) {
  const glyph = "block size-2.5 shrink-0 stroke-[2.5]";

  switch (kind) {
    case "active":
      return (
        <StatusIconDot bgClassName="bg-green-500 dark:bg-green-600">
          <Check className={glyph} strokeWidth={3} aria-hidden />
        </StatusIconDot>
      );
    case "out_of_stock":
      return (
        <StatusIconDot bgClassName="bg-rose-500 dark:bg-rose-600">
          <X className={glyph} strokeWidth={3} aria-hidden />
        </StatusIconDot>
      );
    case "low_stock":
      return (
        <StatusIconDot bgClassName="bg-amber-500 dark:bg-amber-600">
          <AlertTriangle
            className="size-2 shrink-0 stroke-[2] block translate-y-[-0.5px]"
            strokeWidth={2}
            aria-hidden
          />
        </StatusIconDot>
      );
    case "inactive":
      return (
        <StatusIconDot bgClassName="bg-slate-500 dark:bg-slate-600">
          <Minus className={glyph} strokeWidth={3} aria-hidden />
        </StatusIconDot>
      );
    default:
      return null;
  }
}

/**
 * Estados (producto activo salvo descontinuado):
 * 1. Descontinuado — `!isActive`
 * 2. Sin stock — activo y `stock === 0`
 * 3. Bajo stock — activo, `stock > 0` y `stock < minStock` (si `minStock > 0`)
 * 4. Activo — resto
 */
/** Vista previa del badge para filtros / UI sin fila de producto (mismas etiquetas que en tabla). */
export function previewBadgeForStockStatusFilter(
  status: StockBadgeKind | "ALL",
): StockBadge | null {
  if (status === "ALL") return null;
  switch (status) {
    case "active":
      return { kind: "active", label: "Activo", title: "Stock en rango normal." };
    case "inactive":
      return {
        kind: "inactive",
        label: "Descontinuado",
        title: "Producto inactivo o descontinuado en catálogo.",
      };
    case "out_of_stock":
      return { kind: "out_of_stock", label: "Sin stock", title: "Stock en cero; producto activo." };
    case "low_stock":
      return {
        kind: "low_stock",
        label: "Bajo stock",
        title: "Stock por debajo del mínimo configurado.",
      };
    default:
      return null;
  }
}

export function getStockBadge(
  stock: number,
  isActive: boolean,
  minStock: number,
): StockBadge {
  const min = Math.max(0, Math.floor(minStock));

  if (!isActive) {
    return {
      kind: "inactive",
      label: "Descontinuado",
      title: "Producto inactivo o descontinuado en catálogo.",
    };
  }

  if (stock === 0) {
    return {
      kind: "out_of_stock",
      label: "Sin stock",
      title: "Stock en cero; producto activo.",
    };
  }

  if (min > 0 && stock < min) {
    return {
      kind: "low_stock",
      label: "Bajo stock",
      title: `Stock por debajo del mínimo (${min}).`,
    };
  }

  return {
    kind: "active",
    label: "Activo",
    title: "Stock en rango normal.",
  };
}

/**
 * Badge estilo “outline”: fondo claro, borde fino, icono a la izquierda, texto tipo muted (shadcn-like).
 */
export function StockBadgeSpan({
  badge,
  className = "",
}: {
  badge: StockBadge;
  className?: string;
}): ReactNode {
  const base =
    "inline-flex w-fit max-w-full shrink-0 items-center justify-center gap-1 whitespace-nowrap " +
    "rounded-full border border-slate-200/90 bg-white py-0.5 pl-1 pr-2 text-xs font-medium " +
    "transition-colors outline-none " +
    "focus-visible:border-slate-300 focus-visible:ring-[3px] focus-visible:ring-primary/25 " +
    "[&_svg]:pointer-events-none dark:border-slate-700 dark:bg-slate-950/80";

  return (
    <span
      data-slot="badge"
      className={`${base} ${className}`.trim()}
      title={badge.title}
    >
      <BadgeLeadingIcon kind={badge.kind} />
      <span className="!leading-none text-brand-inkMuted">{badge.label}</span>
    </span>
  );
}
