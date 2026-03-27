"use client";

import type { ColumnDef, VisibilityState } from "@tanstack/react-table";
import { ProductType } from "@prisma/client";
import {
  BadgeDollarSign,
  CopyPlus,
  Eye,
  ListFilter,
  Package,
  Pencil,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { ReusableDataTable } from "@/components/reusable-data-table";
import { DATA_TABLE_CONTROL_BORDER_CLASSES } from "@/components/reusable-data-table";
import { getStockBadge, StockBadgeSpan } from "@/lib/inventario-stock-badge";
import { PRODUCT_TYPE_LABEL, PRODUCT_TYPE_SELECT_OPTIONS } from "@/lib/product-ui";
import { listProductsTable, type ProductTableRow } from "@/services/inventario.service";

const money = new Intl.NumberFormat("es-EC", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
});

const ROW_ACTION_MENU_BTN =
  "flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-slate-700 hover:bg-slate-50";

function closeParentDetails(el: HTMLElement) {
  const d = el.closest("details");
  if (d) d.open = false;
}

/** Columnas ocultas al inicio. Categoría y tipo van visibles justo después de Marca. */
const INVENTARIO_INITIAL_COLUMN_VISIBILITY: VisibilityState = {
  barcode: false,
  location: false,
  oemReference: false,
};

const columns: ColumnDef<ProductTableRow>[] = [
  {
    accessorKey: "name",
    meta: { headerLabel: "Nombre" },
    header: () => (
      <div className="whitespace-nowrap leading-none font-semibold text-[#64748b]">
        Nombre
      </div>
    ),
    cell: ({ row }) => (
      <div className="font-semibold text-[#1e293b]">{row.original.name}</div>
    ),
  },
  {
    accessorKey: "brand",
    meta: { headerLabel: "Marca" },
    header: () => (
      <div className="whitespace-nowrap leading-none font-semibold text-[#64748b]">
        Marca
      </div>
    ),
    cell: ({ row }) => (
      <div className="text-[#1e293b]">{row.original.brand ?? "-"}</div>
    ),
  },
  {
    accessorKey: "category",
    meta: { headerLabel: "Categoría" },
    header: () => (
      <div className="whitespace-nowrap leading-none font-semibold text-[#64748b]">
        Categoría
      </div>
    ),
    cell: ({ row }) => (
      <div className="text-[#1e293b]">{row.original.category}</div>
    ),
  },
  {
    accessorKey: "type",
    meta: { headerLabel: "Tipo" },
    header: () => (
      <div className="whitespace-nowrap leading-none font-semibold text-[#64748b]">
        Tipo
      </div>
    ),
    cell: ({ row }) => (
      <div className="text-[#1e293b]">{PRODUCT_TYPE_LABEL[row.original.type]}</div>
    ),
  },
  {
    accessorKey: "sku",
    meta: { headerLabel: "ID" },
    header: () => (
      <div className="whitespace-nowrap leading-none font-mono font-semibold text-[#64748b]">
        ID
      </div>
    ),
    cell: ({ row }) => (
      <div className="font-mono text-[14px] text-[#1e293b] tabular-nums">
        {row.original.sku ?? "-"}
      </div>
    ),
  },
  {
    accessorKey: "barcode",
    meta: { headerLabel: "Código de barras" },
    header: () => (
      <div className="whitespace-nowrap leading-none font-mono font-semibold text-[#64748b]">
        Código de barras
      </div>
    ),
    cell: ({ row }) => (
      <div className="font-mono text-[14px] text-[#1e293b] tabular-nums">
        {row.original.barcode ?? "-"}
      </div>
    ),
  },
  {
    accessorKey: "stock",
    meta: { headerLabel: "Stock" },
    header: () => (
      <div className="w-full whitespace-nowrap leading-none text-center font-semibold text-[#64748b]">
        Stock
      </div>
    ),
    cell: ({ row }) => (
      <div className="w-full text-center text-[14px] font-medium tracking-tight text-[#1e293b] tabular-nums">
        {row.original.stock}
      </div>
    ),
  },
  {
    accessorKey: "minStock",
    meta: { headerLabel: "Stock mínimo" },
    header: () => (
      <div className="w-full whitespace-nowrap leading-none text-center font-semibold text-[#64748b]">
        Stock mínimo
      </div>
    ),
    cell: ({ row }) => (
      <div className="w-full text-center text-[14px] font-medium tracking-tight text-[#1e293b] tabular-nums">
        {row.original.minStock}
      </div>
    ),
  },
  {
    id: "stockStatus",
    meta: { headerLabel: "Estado" },
    header: () => (
      <div className="whitespace-nowrap leading-none text-center font-semibold text-[#64748b]">
        Estado
      </div>
    ),
    cell: ({ row }) => {
      const stock = row.original.stock;
      const isActive = row.original.isActive;

      const badge = getStockBadge(stock, isActive, row.original.minStock);

      return (
        <div className="flex justify-center">
          <StockBadgeSpan badge={badge} />
        </div>
      );
    },
  },
  {
    id: "price",
    meta: { headerLabel: "PVP" },
    header: () => (
      <div className="w-full whitespace-nowrap leading-none text-center font-semibold text-[#64748b]">
        PVP
      </div>
    ),
    cell: ({ row }) => (
      <div className="w-full text-right text-[14px] font-medium tracking-tight text-[#1e293b] tabular-nums">
        {money.format(row.original.priceExcludingTax)}
      </div>
    ),
  },
  {
    accessorKey: "location",
    meta: { headerLabel: "Ubicación" },
    header: () => (
      <div className="whitespace-nowrap leading-none font-semibold text-[#64748b]">
        Ubicación
      </div>
    ),
    cell: ({ row }) => (
      <div className="text-[#1e293b]">{row.original.location ?? "-"}</div>
    ),
  },
  {
    accessorKey: "oemReference",
    meta: { headerLabel: "Ref. OEM" },
    header: () => (
      <div className="whitespace-nowrap leading-none font-semibold text-[#64748b]">
        Ref. OEM
      </div>
    ),
    cell: ({ row }) => (
      <div className="font-mono text-[14px] text-[#1e293b]">{row.original.oemReference ?? "-"}</div>
    ),
  },
  {
    id: "actions",
    meta: { headerLabel: "Acciones" },
    header: () => (
      <div className="whitespace-nowrap leading-none text-center font-semibold text-[#64748b]">
        Acciones
      </div>
    ),
    enableSorting: false,
    enableHiding: false,
    cell: ({ row }) => (
      <div className="flex justify-center">
        <details className="relative">
          <summary
            className="list-none inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200/60 [&::-webkit-details-marker]:hidden"
            aria-label="Abrir acciones"
            title="Acciones"
          >
            <span
              aria-hidden="true"
              className="flex flex-col items-center justify-center gap-[2px]"
            >
              <span className="h-1 w-1 rounded-full bg-slate-600" />
              <span className="h-1 w-1 rounded-full bg-slate-600" />
              <span className="h-1 w-1 rounded-full bg-slate-600" />
            </span>
          </summary>
          <div className="absolute right-0 top-full z-20 mt-2 min-w-[200px] overflow-hidden rounded-xl border border-[#F1F5F9] bg-white py-1 shadow-lg">
            <div className="flex flex-col px-1">
              <Link
                href={`/inventario/${row.original.id}`}
                className={ROW_ACTION_MENU_BTN}
                onClick={(e) => closeParentDetails(e.currentTarget)}
              >
                <Eye className="h-4 w-4 shrink-0 text-slate-500" strokeWidth={1.75} aria-hidden />
                Ver
              </Link>
              <Link
                href={`/inventario/${row.original.id}/editar`}
                className={ROW_ACTION_MENU_BTN}
                onClick={(e) => closeParentDetails(e.currentTarget)}
              >
                <Pencil className="h-4 w-4 shrink-0 text-slate-500" strokeWidth={1.75} aria-hidden />
                Editar
              </Link>
              <button
                type="button"
                className={ROW_ACTION_MENU_BTN}
                onClick={(e) => {
                  closeParentDetails(e.currentTarget);
                }}
              >
                <CopyPlus className="h-4 w-4 shrink-0 text-slate-500" strokeWidth={1.75} aria-hidden />
                Duplicar producto
              </button>
              <button
                type="button"
                className={ROW_ACTION_MENU_BTN}
                onClick={(e) => {
                  closeParentDetails(e.currentTarget);
                }}
              >
                <BadgeDollarSign
                  className="h-4 w-4 shrink-0 text-slate-500"
                  strokeWidth={1.75}
                  aria-hidden
                />
                Cambiar PVP
              </button>
              <button
                type="button"
                className={ROW_ACTION_MENU_BTN}
                onClick={(e) => {
                  closeParentDetails(e.currentTarget);
                }}
              >
                <Package className="h-4 w-4 shrink-0 text-slate-500" strokeWidth={1.75} aria-hidden />
                Ajuste de stock
              </button>
            </div>
          </div>
        </details>
      </div>
    ),
  },
];

export function InventarioTable({ refreshSignal }: { refreshSignal?: number }) {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState("");
  const [debouncedCategory, setDebouncedCategory] = useState("");
  const [typeFilter, setTypeFilter] = useState<ProductType | "ALL">("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [data, setData] = useState<{ rows: ProductTableRow[]; total: number }>({
    rows: [],
    total: 0,
  });
  /** `useTransition` + `async` deja `pending` en falso durante el await → flash de “sin resultados”. */
  const [isFetching, setIsFetching] = useState(true);
  const fetchTicketRef = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 320);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedCategory(category), 320);
    return () => clearTimeout(t);
  }, [category]);

  useEffect(() => {
    const t = setTimeout(() => setPage(1), 0);
    return () => clearTimeout(t);
  }, [debouncedSearch, debouncedCategory, typeFilter]);

  const load = useCallback(() => {
    const ticket = ++fetchTicketRef.current;
    setIsFetching(true);
    void (async () => {
      try {
        const res = await listProductsTable({
          page,
          pageSize,
          search: debouncedSearch,
          type: typeFilter,
          category: debouncedCategory,
        });
        if (ticket !== fetchTicketRef.current) return;
        setData(res);
      } finally {
        if (ticket === fetchTicketRef.current) setIsFetching(false);
      }
    })();
  }, [page, pageSize, debouncedSearch, typeFilter, debouncedCategory]);

  useEffect(() => {
    load();
  }, [load, refreshSignal]);

  const exportCsv = useCallback(() => {
    const rows = data.rows;

    const escapeCell = (value: unknown) => {
      const str = value === null || value === undefined ? "" : String(value);
      // CSV seguro: comillas dobles escapadas
      return `"${str.replaceAll('"', '""')}"`;
    };

    const headers = [
      "Nombre",
      "Marca",
      "Categoría",
      "Tipo",
      "ID",
      "Stock",
      "Stock mínimo",
      "Estado",
      "PVP (sin IVA)",
      "Ubicación",
      "Referencia OEM",
    ];

    const csv = [
      headers.map(escapeCell).join(";"),
      ...rows.map((r) => {
        const estado = getStockBadge(r.stock, r.isActive, r.minStock).label;
        return [
          r.name,
          r.brand,
          r.category,
          PRODUCT_TYPE_LABEL[r.type],
          r.sku,
          r.stock,
          r.minStock,
          estado,
          r.priceExcludingTax,
          r.location ?? "",
          r.oemReference ?? "",
        ]
          .map(escapeCell)
          .join(";");
      }),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `inventario_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }, [data.rows]);

  return (
    <ReusableDataTable<ProductTableRow>
      data={data.rows}
      columns={columns}
      initialColumnVisibility={INVENTARIO_INITIAL_COLUMN_VISIBILITY}
      getRowId={(r) => String(r.id)}
      isLoading={isFetching}
      loadingVariant="skeletonBody"
      skeletonRowCount={pageSize}
      onRefresh={load}
      onExport={exportCsv}
      emptyMessage="No hay productos que coincidan con los filtros."
      toolbarVariant="inventoryDense"
      enableClearSearch={false}
      serverSearch={{
        enabled: true,
        value: search,
        onChange: setSearch,
        placeholder: "Buscar por nombre, ID, marca, categoría, OEM…",
      }}
      toolbarExtras={
        <details className="relative">
          <summary
            className="list-none flex h-10 cursor-pointer items-center justify-center rounded-xl border border-slate-200/90 bg-slate-50/50 px-3 text-sm font-semibold text-slate-600 shadow-none transition-[color,box-shadow,opacity] hover:border-slate-300 [&::-webkit-details-marker]:hidden"
            aria-label="Filtros"
            title="Filtros"
          >
            <ListFilter className="mr-2 shrink-0" size={20} strokeWidth={1.75} />
            <span className="whitespace-nowrap">Filtros</span>
          </summary>

          <div className="absolute left-0 top-full z-20 mt-2 w-[420px] rounded-xl border border-slate-200/90 bg-white p-3 shadow-lg">
            <p className="mb-3 text-xs leading-snug text-brand-inkMuted">
              Primero acota por <span className="font-semibold text-brand-ink">categoría</span>; luego,
              si quieres, por <span className="font-semibold text-brand-ink">tipo</span>.
            </p>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-sm font-semibold text-brand-ink" htmlFor="inv-filter-category">
                  1. Categoría
                </label>
                <input
                  id="inv-filter-category"
                  type="search"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Ej. Lubricantes, Filtros…"
                  className={`${DATA_TABLE_CONTROL_BORDER_CLASSES} w-full bg-white px-4 text-sm text-brand-inkStrong placeholder:text-brand-inkSubtle`}
                  aria-label="Filtrar por categoría"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-sm font-semibold text-brand-ink" htmlFor="inv-filter-type">
                  2. Tipo
                </label>
                <select
                  id="inv-filter-type"
                  value={typeFilter}
                  onChange={(e) =>
                    setTypeFilter(
                      (e.target.value === "ALL"
                        ? "ALL"
                        : e.target.value) as ProductType | "ALL",
                    )
                  }
                  className={`${DATA_TABLE_CONTROL_BORDER_CLASSES} w-full bg-white px-4 text-sm text-brand-inkStrong`}
                  aria-label="Filtrar por tipo de producto"
                >
                  <option value="ALL">Todos los tipos</option>
                  {PRODUCT_TYPE_SELECT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </details>
      }
      serverPagination={{
        enabled: true,
        currentPage: page,
        pageSize,
        totalCount: data.total,
        onPageChange: setPage,
        onPageSizeChange: (n) => {
          setPageSize(n);
          setPage(1);
        },
      }}
    />
  );
}
