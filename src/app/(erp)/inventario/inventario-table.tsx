"use client";

import type { ColumnDef, VisibilityState } from "@tanstack/react-table";
import {
  BadgeDollarSign,
  CopyPlus,
  Eye,
  FilterX,
  ListFilter,
  MoreVertical,
  Package,
  Pencil,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { AjusteStockProductModal } from "./ajuste-stock-product-modal";
import { CambiarPvpProductModal } from "./cambiar-pvp-product-modal";
import { ConfirmDeleteProductModal } from "./confirm-delete-product-modal";
import {
  DATA_TABLE_TOOLBAR_SUMMARY_INVENTORY_DENSE,
  ReusableDataTable,
} from "@/components/reusable-data-table";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import {
  getStockBadge,
  previewBadgeForStockStatusFilter,
  StockBadgeSpan,
} from "@/lib/inventario-stock-badge";
import {
  listInventoryCategoryFilterOptions,
  listInventoryTypeFilterOptions,
  listProductsTable,
  listProductsTableForExport,
  type InventoryTableStockStatusFilter,
  type ProductTableRow,
} from "@/services/inventario.service";

const InventarioTableReloadContext = createContext<(() => void) | undefined>(undefined);

/** Orden fijo en el desplegable: todos → activo → bajo stock → sin stock → descontinuado. */
const STOCK_STATUS_FILTER_OPTIONS: Array<{
  value: InventoryTableStockStatusFilter;
  label: string;
}> = [
  { value: "ALL", label: "Todos los estados" },
  { value: "active", label: "Activo" },
  { value: "low_stock", label: "Bajo stock" },
  { value: "out_of_stock", label: "Sin stock" },
  { value: "inactive", label: "Descontinuado" },
];

const sortLabelEs = (a: string, b: string) =>
  a.localeCompare(b, "es", { sensitivity: "base" });

const money = new Intl.NumberFormat("es-EC", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
});

const ROW_ACTION_MENU_BTN =
  "group/menuaction flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-left text-sm font-bold text-slate-700 outline-none " +
  "transition-all duration-150 ease-out " +
  "hover:bg-slate-100/90 hover:text-slate-950 hover:shadow-sm " +
  "active:scale-[0.99] active:bg-slate-200/40 " +
  "disabled:pointer-events-none disabled:opacity-50 disabled:hover:bg-transparent";

const ROW_ACTION_MENU_ICON =
  "h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150 ease-out group-hover/menuaction:scale-110";

const ROW_ACTION_MENU_DELETE_BTN =
  "group/delete flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-left text-sm font-bold text-rose-700 outline-none " +
  "transition-all duration-150 ease-out " +
  "hover:bg-rose-100/85 hover:text-rose-950 hover:shadow-sm " +
  "active:scale-[0.99] active:bg-rose-100/70 " +
  "disabled:pointer-events-none disabled:opacity-50 disabled:hover:bg-transparent";

const ROW_ACTIONS_MENU_MIN_W = 200;

function RowActionsMenu({ row }: { row: ProductTableRow }) {
  const reloadTable = useContext(InventarioTableReloadContext);
  const menuId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuPanelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [pvpOpen, setPvpOpen] = useState(false);
  const [stockOpen, setStockOpen] = useState(false);

  const updatePosition = useCallback(() => {
    const t = triggerRef.current;
    if (!t || typeof window === "undefined") return;
    const r = t.getBoundingClientRect();
    const maxLeft = window.innerWidth - ROW_ACTIONS_MENU_MIN_W - 8;
    const left = Math.min(Math.max(8, r.right - ROW_ACTIONS_MENU_MIN_W), maxLeft);
    setPos({ top: r.bottom + 8, left });
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const onScrollOrResize = () => updatePosition();
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    return () => {
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const closeIfOutside = (e: PointerEvent) => {
      const target = e.target;
      if (!(target instanceof Node)) return;
      if (triggerRef.current?.contains(target)) return;
      if (menuPanelRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", closeIfOutside, true);
    return () => document.removeEventListener("pointerdown", closeIfOutside, true);
  }, [open]);

  const portal =
    open && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={menuPanelRef}
            id={menuId}
            role="menu"
            className="fixed z-[200] min-w-[200px] overflow-hidden rounded-xl border border-[#F1F5F9] bg-white py-1 shadow-lg"
            style={{ top: pos.top, left: pos.left }}
          >
            <div className="flex flex-col px-1">
              <Link
                href={`/inventario/${row.id}`}
                className={ROW_ACTION_MENU_BTN}
                role="menuitem"
                onClick={() => setOpen(false)}
              >
                <Eye className={ROW_ACTION_MENU_ICON} strokeWidth={1.75} aria-hidden />
                Ver
              </Link>
              <Link
                href={`/inventario/${row.id}/editar?from=list`}
                className={ROW_ACTION_MENU_BTN}
                role="menuitem"
                onClick={() => setOpen(false)}
              >
                <Pencil className={ROW_ACTION_MENU_ICON} strokeWidth={1.75} aria-hidden />
                Editar
              </Link>
              <Link
                href={`/inventario/anadir-producto?duplicarDe=${row.id}`}
                className={ROW_ACTION_MENU_BTN}
                role="menuitem"
                onClick={() => setOpen(false)}
              >
                <CopyPlus className={ROW_ACTION_MENU_ICON} strokeWidth={1.75} aria-hidden />
                Duplicar producto
              </Link>
              <button
                type="button"
                role="menuitem"
                className={ROW_ACTION_MENU_BTN}
                title="Cambiar precio sin IVA / PVP con IVA"
                onClick={() => {
                  setOpen(false);
                  setPvpOpen(true);
                }}
              >
                <BadgeDollarSign className={ROW_ACTION_MENU_ICON} strokeWidth={1.75} aria-hidden />
                Cambiar PVP
              </button>
              <button
                type="button"
                role="menuitem"
                className={ROW_ACTION_MENU_BTN}
                title="Ajustar cantidad en inventario"
                onClick={() => {
                  setOpen(false);
                  setStockOpen(true);
                }}
              >
                <Package className={ROW_ACTION_MENU_ICON} strokeWidth={1.75} aria-hidden />
                Ajuste de stock
              </button>
              <button
                type="button"
                role="menuitem"
                className={ROW_ACTION_MENU_DELETE_BTN}
                onClick={() => {
                  setOpen(false);
                  setDeleteOpen(true);
                }}
              >
                <Trash2
                  className="h-4 w-4 shrink-0 text-rose-600 transition-transform duration-150 ease-out group-hover/delete:scale-110"
                  strokeWidth={1.75}
                  aria-hidden
                />
                Eliminar producto
              </button>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div className="flex flex-col items-center">
      <div className="flex justify-center">
        <button
          ref={triggerRef}
          type="button"
          data-state={open ? "open" : "closed"}
          className={
            "group/trigger inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg " +
            "border border-transparent text-brand-inkMuted outline-none " +
            "transition-[color,background-color,border-color,box-shadow,transform] duration-150 ease-out " +
            "hover:border-slate-200/90 hover:bg-slate-100 hover:text-brand-inkStrong hover:shadow-sm " +
            "active:scale-[0.96] active:bg-slate-200/75 " +
            "focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-2 " +
            "data-[state=open]:border-primary/40 data-[state=open]:bg-[#00F2FF]/14 data-[state=open]:text-brand-inkStrong data-[state=open]:shadow-sm"
          }
          aria-label="Abrir acciones"
          aria-expanded={open}
          aria-haspopup="menu"
          aria-controls={open ? menuId : undefined}
          title="Acciones"
          onClick={() => {
            setOpen((o) => {
              const next = !o;
              if (next) requestAnimationFrame(() => updatePosition());
              return next;
            });
          }}
        >
          <MoreVertical
            className="h-4 w-4 shrink-0 transition-transform duration-150 ease-out group-hover/trigger:scale-110 group-data-[state=open]/trigger:scale-105"
            strokeWidth={2}
            aria-hidden
          />
        </button>
      </div>
      {portal}

      <CambiarPvpProductModal
        open={pvpOpen}
        onClose={() => setPvpOpen(false)}
        productId={row.id}
        productName={row.name}
        priceExcludingTax={row.priceExcludingTax}
        onSaved={() => reloadTable?.()}
      />

      <AjusteStockProductModal
        open={stockOpen}
        onClose={() => setStockOpen(false)}
        productId={row.id}
        productName={row.name}
        currentStock={row.stock}
        minStock={row.minStock}
        onSaved={() => reloadTable?.()}
      />

      <ConfirmDeleteProductModal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        productId={row.id}
        productName={row.name}
        onDeleted={() => reloadTable?.()}
      />
    </div>
  );
}

/** Columnas ocultas al inicio. Categoría y tipo van visibles justo después de Marca. */
const INVENTARIO_INITIAL_COLUMN_VISIBILITY: VisibilityState = {
  barcode: false,
  location: false,
  oemReference: false,
  profitMarginPercent: false,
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
    accessorKey: "typeName",
    meta: { headerLabel: "Tipo" },
    header: () => (
      <div className="whitespace-nowrap leading-none font-semibold text-[#64748b]">
        Tipo
      </div>
    ),
    cell: ({ row }) => (
      <div className="text-[#1e293b]">{row.original.typeName}</div>
    ),
  },
  {
    accessorKey: "sku",
    meta: { headerLabel: "SKU" },
    header: () => (
      <div className="whitespace-nowrap leading-none font-mono font-semibold text-[#64748b]">
        SKU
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
    cell: ({ row }) => <RowActionsMenu row={row.original} />,
  },
];

export function InventarioTable({ refreshSignal }: { refreshSignal?: number }) {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<number | "ALL">("ALL");
  const [categoryFilterOptions, setCategoryFilterOptions] = useState<
    { id: number; categoryName: string }[]
  >([]);
  const [typeFilter, setTypeFilter] = useState<number | "ALL">("ALL");
  const [stockStatus, setStockStatus] = useState<InventoryTableStockStatusFilter>("ALL");
  const [typeFilterOptions, setTypeFilterOptions] = useState<
    { id: number; typeName: string; categoryName: string }[]
  >([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [data, setData] = useState<{ rows: ProductTableRow[]; total: number }>({
    rows: [],
    total: 0,
  });
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportPending, setExportPending] = useState<"all" | "page" | null>(null);
  /** `useTransition` + `async` deja `pending` en falso durante el await → flash de “sin resultados”. */
  const [isFetching, setIsFetching] = useState(true);
  const fetchTicketRef = useRef(0);
  const filtersDetailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const el = filtersDetailsRef.current;
    if (!el) return;

    const closeIfOutside = (e: PointerEvent) => {
      if (!el.open) return;
      const t = e.target;
      if (t instanceof Node && el.contains(t)) return;
      el.open = false;
    };

    document.addEventListener("pointerdown", closeIfOutside, true);
    return () => document.removeEventListener("pointerdown", closeIfOutside, true);
  }, []);

  useEffect(() => {
    void listInventoryCategoryFilterOptions().then(setCategoryFilterOptions);
    void listInventoryTypeFilterOptions().then(setTypeFilterOptions);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 320);
    return () => clearTimeout(t);
  }, [search]);

  const selectedCategoryName = useMemo(() => {
    if (categoryFilter === "ALL") return null;
    return categoryFilterOptions.find((c) => c.id === categoryFilter)?.categoryName ?? null;
  }, [categoryFilter, categoryFilterOptions]);

  const typeFilterOptionsScoped = useMemo(() => {
    if (categoryFilter === "ALL" || selectedCategoryName === null) return typeFilterOptions;
    return typeFilterOptions.filter((o) => o.categoryName === selectedCategoryName);
  }, [categoryFilter, selectedCategoryName, typeFilterOptions]);

  const categorySelectOptions = useMemo(() => {
    const rest = categoryFilterOptions
      .map((c) => ({ value: String(c.id), label: c.categoryName }))
      .sort((x, y) => sortLabelEs(x.label, y.label));
    return [{ value: "ALL", label: "Todas las categorías" }, ...rest];
  }, [categoryFilterOptions]);

  const typeSelectOptions = useMemo(() => {
    const rest = typeFilterOptionsScoped
      .map((o) => ({
        value: String(o.id),
        label:
          categoryFilter === "ALL"
            ? `${o.categoryName} · ${o.typeName}`
            : o.typeName,
      }))
      .sort((x, y) => sortLabelEs(x.label, y.label));
    return [{ value: "ALL", label: "Todos los tipos" }, ...rest];
  }, [typeFilterOptionsScoped, categoryFilter]);

  const stockSelectOptions = useMemo(
    () => STOCK_STATUS_FILTER_OPTIONS.map((o) => ({ value: o.value, label: o.label })),
    [],
  );

  useEffect(() => {
    if (typeFilter === "ALL") return;
    if (!typeFilterOptionsScoped.some((o) => o.id === typeFilter)) {
      setTypeFilter("ALL");
    }
  }, [categoryFilter, typeFilter, typeFilterOptionsScoped]);

  useEffect(() => {
    const t = setTimeout(() => setPage(1), 0);
    return () => clearTimeout(t);
  }, [debouncedSearch, categoryFilter, typeFilter, stockStatus]);

  const load = useCallback(() => {
    const ticket = ++fetchTicketRef.current;
    setIsFetching(true);
    void (async () => {
      try {
        const res = await listProductsTable({
          page,
          pageSize,
          search: debouncedSearch,
          typeProductId: typeFilter,
          categoryId: categoryFilter,
          stockStatus,
        });
        if (ticket !== fetchTicketRef.current) return;
        setData(res);
      } finally {
        if (ticket === fetchTicketRef.current) setIsFetching(false);
      }
    })();
  }, [page, pageSize, debouncedSearch, typeFilter, categoryFilter, stockStatus]);

  useEffect(() => {
    load();
  }, [load, refreshSignal]);

  const exportCsvRows = useCallback((rows: ProductTableRow[]) => {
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
      "SKU",
      "Stock",
      "Stock mínimo",
      "Estado",
      "PVP (sin IVA)",
      "Margen %",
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
          r.typeName,
          r.sku,
          r.stock,
          r.minStock,
          estado,
          r.priceExcludingTax,
          r.profitMarginPercent === null || r.profitMarginPercent === undefined
            ? ""
            : `${r.profitMarginPercent.toFixed(2)}%`,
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
  }, []);

  const openExportModal = useCallback(() => {
    if (exportPending) return;
    setExportModalOpen(true);
  }, [exportPending]);

  const downloadPageCsv = useCallback(() => {
    if (exportPending) return;
    exportCsvRows(data.rows);
    setExportModalOpen(false);
  }, [data.rows, exportCsvRows, exportPending]);

  const downloadAllCsv = useCallback(async () => {
    if (exportPending) return;
    setExportPending("all");
    try {
      const allRows = await listProductsTableForExport({
        search: debouncedSearch,
        typeProductId: typeFilter,
        categoryId: categoryFilter,
        stockStatus,
      });
      exportCsvRows(allRows);
      setExportModalOpen(false);
    } finally {
      setExportPending(null);
    }
  }, [
    categoryFilter,
    debouncedSearch,
    exportCsvRows,
    exportPending,
    stockStatus,
    typeFilter,
  ]);

  const filtersActive =
    categoryFilter !== "ALL" || typeFilter !== "ALL" || stockStatus !== "ALL";

  return (
    <InventarioTableReloadContext.Provider value={load}>
    <ReusableDataTable<ProductTableRow>
      data={data.rows}
      columns={columns}
      initialColumnVisibility={INVENTARIO_INITIAL_COLUMN_VISIBILITY}
      getRowId={(r) => String(r.id)}
      isLoading={isFetching}
      loadingVariant="skeletonBody"
      skeletonRowCount={pageSize}
      onRefresh={load}
      onExport={openExportModal}
      emptyMessage="No hay productos que coincidan con los filtros."
      toolbarVariant="inventoryDense"
      enableClearSearch={false}
      serverSearch={{
        enabled: true,
        value: search,
        onChange: setSearch,
        placeholder: "Buscar por nombre, SKU, marca, categoría, OEM…",
      }}
      toolbarExtras={
        <div className="flex shrink-0 items-center gap-2">
          <details ref={filtersDetailsRef} className="relative">
            <summary
              className={DATA_TABLE_TOOLBAR_SUMMARY_INVENTORY_DENSE}
              aria-label="Filtros"
              title="Filtros: categoría, tipo y estado"
            >
              <ListFilter className="mr-2 shrink-0" size={20} strokeWidth={1.75} />
              <span className="whitespace-nowrap">Filtros</span>
            </summary>

            <div className="absolute left-0 top-full z-50 mt-2 w-[420px] rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <span className="text-sm font-semibold text-brand-ink">1. Categoría</span>
                <Select
                  options={categorySelectOptions}
                  value={categoryFilter === "ALL" ? "ALL" : String(categoryFilter)}
                  onChange={(v) => {
                    setCategoryFilter(v === "ALL" ? "ALL" : Number(v));
                    setTypeFilter("ALL");
                  }}
                  placeholder="Todas las categorías"
                  ariaLabel="Filtrar por categoría"
                />
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-sm font-semibold text-brand-ink">2. Tipo</span>
                <Select
                  options={typeSelectOptions}
                  value={typeFilter === "ALL" ? "ALL" : String(typeFilter)}
                  onChange={(v) => {
                    setTypeFilter(v === "ALL" ? "ALL" : Number(v));
                  }}
                  placeholder="Todos los tipos"
                  ariaLabel="Filtrar por tipo de producto"
                />
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-sm font-semibold text-brand-ink">3. Estado</span>
                <Select
                  options={stockSelectOptions}
                  value={stockStatus}
                  onChange={(v) => {
                    setStockStatus(v as InventoryTableStockStatusFilter);
                  }}
                  placeholder="Todos los estados"
                  ariaLabel="Filtrar por estado de stock"
                  renderOption={(opt) => {
                    const badge = previewBadgeForStockStatusFilter(
                      opt.value as InventoryTableStockStatusFilter,
                    );
                    if (!badge) {
                      return (
                        <span className="text-sm text-brand-inkMuted">{opt.label}</span>
                      );
                    }
                    return <StockBadgeSpan badge={badge} />;
                  }}
                  renderSelected={(opt, ph) => {
                    if (!opt) {
                      return <span className="text-brand-inkSubtle">{ph}</span>;
                    }
                    if (opt.value === "ALL") {
                      return (
                        <span className="text-brand-inkStrong">{opt.label}</span>
                      );
                    }
                    const badge = previewBadgeForStockStatusFilter(
                      opt.value as InventoryTableStockStatusFilter,
                    );
                    return badge ? (
                      <span className="inline-flex min-w-0 max-w-full justify-start">
                        <StockBadgeSpan badge={badge} className="max-w-full" />
                      </span>
                    ) : (
                      <span className="text-brand-inkStrong">{opt.label}</span>
                    );
                  }}
                />
              </div>
            </div>
          </div>
          </details>

          {filtersActive ? (
            <button
              type="button"
              className={
                "flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-sm font-semibold text-brand-ink shadow-sm outline-none " +
                "transition-all duration-150 ease-out " +
                "hover:border-slate-300 hover:bg-slate-50 active:scale-[0.95] active:bg-slate-100/90 " +
                "focus-visible:ring-2 focus-visible:ring-primary/35 focus-visible:ring-offset-2"
              }
              aria-label="Quitar filtros de categoría, tipo y estado"
              title="Restablecer categoría, tipo y estado a «todos»"
              onClick={() => {
                setCategoryFilter("ALL");
                setTypeFilter("ALL");
                setStockStatus("ALL");
                if (filtersDetailsRef.current) filtersDetailsRef.current.open = false;
              }}
            >
              <FilterX className="h-4 w-4 shrink-0 text-brand-inkMuted" strokeWidth={1.75} aria-hidden />
              <span className="whitespace-nowrap">Limpiar filtros</span>
            </button>
          ) : null}
        </div>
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
    <Modal
      open={exportModalOpen}
      onClose={() => setExportModalOpen(false)}
      title="Exportar inventario"
      variant="confirm"
      maxWidthClassName="max-w-[32rem]"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
          <Button
            variant="secondary"
            className="h-9 w-full border-slate-300/90 bg-white text-sm font-medium text-brand-inkStrong shadow-none hover:border-slate-400/90 hover:bg-slate-100/80 sm:h-9 sm:w-auto"
            onClick={() => setExportModalOpen(false)}
            disabled={Boolean(exportPending)}
          >
            Cancelar
          </Button>
          <Button
            variant="secondary"
            className="h-9 w-full sm:h-9 sm:w-auto"
            disabled={Boolean(exportPending)}
            onClick={() => void downloadPageCsv()}
          >
            Descargar solo esta página ({data.rows.length})
          </Button>
          <Button
            variant="primary"
            className="h-9 w-full sm:h-9 sm:w-auto"
            disabled={Boolean(exportPending)}
            onClick={() => void downloadAllCsv()}
          >
            {exportPending === "all"
              ? "Descargando…"
              : `Descargar todo (${data.total})`}
          </Button>
        </div>
      }
    >
      <div className="space-y-2 text-sm leading-relaxed">
        <p className="text-brand-inkStrong">¿Qué deseas descargar?</p>
        <p className="text-[13px] text-brand-inkMuted">
          La exportación respeta los filtros y búsqueda actuales.
        </p>
      </div>
    </Modal>
    </InventarioTableReloadContext.Provider>
  );
}
