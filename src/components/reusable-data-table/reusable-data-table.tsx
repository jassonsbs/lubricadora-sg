"use client";

import {
  type Column,
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  type Table as TanstackTable,
  useReactTable,
  type VisibilityState,
} from "@tanstack/react-table";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Download,
  Search,
  RefreshCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function columnVisibilityMenuLabel<TData>(column: Column<TData, unknown>): string {
  const meta = column.columnDef.meta as { headerLabel?: string } | undefined;
  return (
    meta?.headerLabel ??
    (typeof column.columnDef.header === "string"
      ? column.columnDef.header
      : column.id)
  );
}

function ColumnVisibilityMenu<TData>({
  table,
  onResetDefaults,
}: {
  table: TanstackTable<TData>;
  onResetDefaults?: () => void;
}) {
  const menuColumns = table
    .getAllLeafColumns()
    .filter((column) => column.getCanHide?.() ?? true)
    .sort((a, b) =>
      columnVisibilityMenuLabel(a).localeCompare(columnVisibilityMenuLabel(b), "es", {
        sensitivity: "base",
      }),
    );

  return (
    <div className="absolute right-0 top-full z-20 mt-2 w-64 rounded-xl border border-slate-200/90 bg-white p-2 shadow-lg">
      <div className="max-h-[min(60vh,320px)] space-y-0.5 overflow-y-auto pr-0.5">
        {menuColumns.map((column) => {
          const label = columnVisibilityMenuLabel(column);

          return (
            <label
              key={column.id}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
            >
              <input
                type="checkbox"
                className="h-4 w-4 shrink-0 rounded border-slate-300"
                checked={column.getIsVisible()}
                onChange={(e) => column.toggleVisibility(!!e.target.checked)}
              />
              <span className="min-w-0 truncate">{label}</span>
            </label>
          );
        })}
      </div>
      {onResetDefaults ? (
        <div className="mt-2 border-t border-slate-100 pt-2">
          <button
            type="button"
            className="w-full rounded-lg px-2 py-1.5 text-left text-sm font-medium text-slate-900 hover:bg-slate-50"
            onClick={onResetDefaults}
          >
            Restablecer columnas
          </button>
        </div>
      ) : null}
    </div>
  );
}

function ColumnVisibilityDetails<TData>({
  table,
  onResetDefaults,
  summaryVariant,
}: {
  table: TanstackTable<TData>;
  onResetDefaults: () => void;
  summaryVariant: "default" | "inventoryDense";
}) {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const el = detailsRef.current;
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

  const summaryClass =
    summaryVariant === "inventoryDense"
      ? "list-none flex h-10 cursor-pointer items-center justify-center rounded-xl border border-slate-200/90 bg-slate-50/50 px-3 text-sm font-semibold text-slate-600 shadow-none transition-[color,box-shadow,opacity] hover:border-slate-300 [&::-webkit-details-marker]:hidden"
      : "list-none flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-slate-200/90 bg-white p-0 text-sm font-semibold text-slate-700 shadow-sm transition-[color,box-shadow,opacity] hover:border-slate-300 sm:w-auto sm:px-3 sm:py-0 [&::-webkit-details-marker]:hidden";

  return (
    <details ref={detailsRef} className="relative">
      <summary className={summaryClass} aria-label="Columnas">
        {summaryVariant === "inventoryDense" ? (
          <>
            <SlidersHorizontal className="mr-2 shrink-0" size={20} strokeWidth={1.75} />
            <span className="whitespace-nowrap">Columnas</span>
            <ChevronDown className="ml-1 shrink-0" size={20} strokeWidth={1.75} />
          </>
        ) : (
          <>
            <SlidersHorizontal className="mr-0 h-4 w-4 shrink-0 sm:mr-2" strokeWidth={1.75} />
            <span className="hidden sm:inline">Columnas</span>
            <ChevronDown className="ml-0 hidden h-4 w-4 shrink-0 sm:ml-1 sm:inline" strokeWidth={1.75} />
          </>
        )}
      </summary>

      <ColumnVisibilityMenu table={table} onResetDefaults={onResetDefaults} />
    </details>
  );
}

/** Basado en el patrón `ReusableDataTable` de XMART_BACKOFFICE (TanStack Table + paginación en servidor). */
export const DATA_TABLE_CONTROL_BORDER_CLASSES =
  "h-10 rounded-xl border border-slate-200/90 shadow-sm transition-shadow hover:border-slate-300 focus:border-slate-300 focus:ring-2 focus:ring-primary/20 outline-none";

export interface ServerPaginationConfig {
  enabled: boolean;
  currentPage: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

export interface ServerSearchConfig {
  enabled: boolean;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export type ReusableDataTableProps<TData> = {
  data: TData[];
  columns: ColumnDef<TData>[];
  getRowId?: (row: TData) => string;
  isLoading?: boolean;
  emptyMessage?: string;
  serverPagination: ServerPaginationConfig;
  serverSearch?: ServerSearchConfig;
  toolbarExtras?: ReactNode;
  /** Valores del desplegable “Filas por página”. Por defecto: 10, 25, 50 y 100. */
  pageSizeOptions?: number[];
  /**
   * Variante de toolbar con layout más denso para `Inventario`.
   */
  toolbarVariant?: "default" | "inventoryDense";
  /**
   * - `overlay`: capa “Cargando…” sobre la tabla (comportamiento por defecto).
   * - `skeletonBody`: mantiene cabecera de columnas y pie; solo el cuerpo muestra filas esqueleto (útil en inventario).
   */
  loadingVariant?: "overlay" | "skeletonBody";
  /** Filas esqueleto cuando `loadingVariant === "skeletonBody"` (por defecto: `pageSize` del servidor). */
  skeletonRowCount?: number;
  /**
   * Acción opcional usada por el botón "Exportar" en la barra superior.
   * Si no se provee, el botón no se muestra.
   */
  onExport?: () => void;
  /**
   * Permite ocultar el botón "Limpiar" cuando hay texto en la búsqueda.
   * Por defecto: true.
   */
  enableClearSearch?: boolean;
  /**
   * Acción opcional usada por el botón "Refrescar" en la barra superior.
   * Si no se provee, el botón no se muestra.
   */
  onRefresh?: () => void;
  /**
   * Habilita el selector de visibilidad de columnas.
   * Por defecto: true.
   */
  enableColumnVisibility?: boolean;
  /**
   * Visibilidad inicial: `false` oculta la columna (por id / accessorKey).
   * Útil para mostrar un subconjunto por defecto y dejar el resto en “Columnas”.
   */
  initialColumnVisibility?: VisibilityState;
};

/** Opciones fijas del pie: filas por página. */
export const DEFAULT_TABLE_PAGE_SIZES = [10, 25, 50, 100] as const;

const DEFAULT_PAGE_SIZES: number[] = [...DEFAULT_TABLE_PAGE_SIZES];

export function ReusableDataTable<TData>({
  data,
  columns,
  getRowId,
  isLoading = false,
  emptyMessage = "Sin resultados.",
  serverPagination,
  serverSearch,
  toolbarExtras,
  pageSizeOptions = DEFAULT_PAGE_SIZES,
  toolbarVariant = "default",
  loadingVariant = "overlay",
  skeletonRowCount,
  onExport,
  enableClearSearch = true,
  onRefresh,
  enableColumnVisibility = true,
  initialColumnVisibility,
}: ReusableDataTableProps<TData>) {
  const pageCount = Math.max(
    1,
    Math.ceil(serverPagination.totalCount / serverPagination.pageSize) || 1,
  );
  const currentPage = serverPagination.currentPage;
  const canPrev = currentPage > 1;
  const canNext = currentPage < pageCount && serverPagination.totalCount > 0;

  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() => ({
    ...(initialColumnVisibility ?? {}),
  }));
  const resetColumnVisibility = useCallback(() => {
    setColumnVisibility({ ...(initialColumnVisibility ?? {}) });
  }, [initialColumnVisibility]);
  const rowsPageSizeDetailsRef = useRef<HTMLDetailsElement | null>(null);

  useEffect(() => {
    const el = rowsPageSizeDetailsRef.current;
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

  const table = useReactTable({
    data,
    columns,
    getRowId,
    state: {
      pagination: {
        pageIndex: currentPage - 1,
        pageSize: serverPagination.pageSize,
      },
      columnVisibility,
    },
    manualPagination: true,
    pageCount,
    getCoreRowModel: getCoreRowModel(),
    enableHiding: enableColumnVisibility,
    onColumnVisibilityChange: setColumnVisibility,
  });

  const visibleLeafColumnsCount = useMemo(() => {
    return table.getAllLeafColumns().filter((c) => c.getIsVisible()).length;
  }, [table]);

  const from =
    serverPagination.totalCount === 0
      ? 0
      : (currentPage - 1) * serverPagination.pageSize + 1;
  const to = Math.min(
    currentPage * serverPagination.pageSize,
    serverPagination.totalCount,
  );

  const showToolbar = Boolean(serverSearch?.enabled || toolbarExtras);
  const hasSearchText = Boolean(serverSearch?.enabled && serverSearch.value.trim());
  const isInventoryDenseToolbar = toolbarVariant === "inventoryDense";

  const useSkeletonBody = loadingVariant === "skeletonBody" && isLoading;
  const skeletonRows = Math.max(
    1,
    Math.min(
      skeletonRowCount ?? serverPagination.pageSize,
      50,
    ),
  );

  const getPageItems = (): Array<number | "ellipsis"> => {
    if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);

    const items: Array<number | "ellipsis"> = [1];
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(pageCount - 1, currentPage + 1);

    if (start > 2) items.push("ellipsis");
    for (let p = start; p <= end; p++) items.push(p);
    if (end < pageCount - 1) items.push("ellipsis");

    items.push(pageCount);
    return items;
  };

  return (
    <div className="w-full space-y-4">
      {showToolbar ? (
        isInventoryDenseToolbar ? (
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              {serverSearch?.enabled ? (
                <div className="relative w-[400px] max-w-[400px]">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    strokeWidth={1.75}
                    aria-hidden
                  />
                  <input
                    type="search"
                    value={serverSearch.value}
                    onChange={(e) => serverSearch.onChange(e.target.value)}
                    placeholder={serverSearch.placeholder ?? "Buscar…"}
                    className={`${DATA_TABLE_CONTROL_BORDER_CLASSES} w-full bg-white pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-400`}
                    aria-label="Buscar en la tabla"
                  />
                </div>
              ) : null}

              {toolbarExtras ? (
                <div className="flex items-center gap-3 flex-shrink-0">{toolbarExtras}</div>
              ) : null}

              {enableClearSearch && hasSearchText ? (
                <Button
                  variant="ghost"
                  className="h-10 rounded-xl px-3 text-slate-600 hover:bg-slate-50/80"
                  onClick={() => serverSearch?.onChange("")}
                  aria-label="Limpiar búsqueda"
                >
                  <X className="mr-1.5 h-4 w-4" strokeWidth={1.75} />
                  <span className="hidden sm:inline">Limpiar</span>
                </Button>
              ) : null}
            </div>

            <div className="flex items-center gap-3 flex-shrink-0">
              {enableColumnVisibility ? (
                <ColumnVisibilityDetails
                  table={table}
                  onResetDefaults={resetColumnVisibility}
                  summaryVariant="inventoryDense"
                />
              ) : null}

              {onExport ? (
                <Button
                  variant="secondary"
                  className={`${DATA_TABLE_CONTROL_BORDER_CLASSES} w-10 p-0 px-0 py-0`}
                  onClick={onExport}
                  aria-label="Exportar"
                >
                  <Download className="shrink-0" size={20} strokeWidth={1.75} />
                </Button>
              ) : null}

              {onRefresh ? (
                <Button
                  variant="secondary"
                  className={`${DATA_TABLE_CONTROL_BORDER_CLASSES} w-10 p-0 px-0 py-0`}
                  onClick={onRefresh}
                  aria-label="Refrescar"
                >
                  <RefreshCcw className="shrink-0" size={20} strokeWidth={1.75} />
                </Button>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 flex-1 items-center gap-2 flex-wrap sm:flex-nowrap sm:overflow-x-auto">
              {serverSearch?.enabled ? (
                <div className="relative w-full max-w-[340px] sm:min-w-[320px]">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    strokeWidth={1.75}
                    aria-hidden
                  />
                  <input
                    type="search"
                    value={serverSearch.value}
                    onChange={(e) => serverSearch.onChange(e.target.value)}
                    placeholder={serverSearch.placeholder ?? "Buscar…"}
                    className={`${DATA_TABLE_CONTROL_BORDER_CLASSES} w-full bg-white pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-400`}
                    aria-label="Buscar en la tabla"
                  />
                </div>
              ) : null}

              {toolbarExtras ? (
                <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                  {toolbarExtras}
                </div>
              ) : null}

              {enableClearSearch && hasSearchText ? (
                <Button
                  variant="ghost"
                  className="h-10 rounded-xl px-3 text-slate-600 hover:bg-slate-50/80"
                  onClick={() => serverSearch?.onChange("")}
                  aria-label="Limpiar búsqueda"
                >
                  <X className="mr-1.5 h-4 w-4" strokeWidth={1.75} />
                  <span className="hidden sm:inline">Limpiar</span>
                </Button>
              ) : null}
            </div>

            <div className="flex items-center gap-2 sm:justify-end flex-shrink-0">
              {enableColumnVisibility ? (
                <ColumnVisibilityDetails
                  table={table}
                  onResetDefaults={resetColumnVisibility}
                  summaryVariant="default"
                />
              ) : null}

              {onRefresh ? (
                <Button
                  variant="secondary"
                  className="h-10 w-10 p-0 rounded-xl sm:w-auto sm:px-3 sm:py-0"
                  onClick={onRefresh}
                  aria-label="Refrescar"
                >
                  <RefreshCcw className="mr-2 h-4 w-4" strokeWidth={1.75} />
                  <span className="hidden sm:inline">Refrescar</span>
                </Button>
              ) : null}
            </div>
          </div>
        )
      ) : null}

      <div
        className="relative rounded-[16px] bg-white shadow-sm"
        aria-busy={isLoading || undefined}
      >
        {isLoading && !useSkeletonBody ? (
          <div
            className="absolute inset-0 z-10 flex items-center justify-center rounded-[16px] bg-white/60 backdrop-blur-[1px]"
            aria-busy="true"
            aria-live="polite"
          >
            <span className="text-sm font-medium text-slate-500">Cargando…</span>
          </div>
        ) : null}
        <div className="overflow-x-auto rounded-t-[16px]">
          <Table className="min-w-[640px]">
            <TableHeader className="bg-slate-50/80">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow
                  key={headerGroup.id}
                  className="hover:bg-transparent"
                >
                  {headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      colSpan={header.colSpan}
                      className="h-[45px] py-0"
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {useSkeletonBody ? (
                Array.from({ length: skeletonRows }, (_, rowIdx) => {
                  const leaves = table.getVisibleLeafColumns();
                  const n = leaves.length || columns.length;
                  return (
                    <TableRow
                      key={`sk-row-${rowIdx}`}
                      className="hover:bg-transparent"
                    >
                      {leaves.map((col, colIdx) => {
                        const isFirst = colIdx === 0;
                        const isLast = colIdx === n - 1;
                        const isCenterish =
                          colIdx > 0 && colIdx < n - 1 && (col.id === "stockStatus" || col.id === "stock");
                        return (
                          <TableCell key={`sk-cell-${rowIdx}-${col.id}`}>
                            <div
                              className={
                                isFirst
                                  ? "h-4 max-w-[min(100%,280px)] rounded-md bg-slate-200/75 animate-pulse"
                                  : isLast
                                    ? "mx-auto h-8 w-8 rounded-xl bg-slate-200/75 animate-pulse"
                                    : `h-4 w-20 rounded-md bg-slate-200/75 animate-pulse ${isCenterish ? "mx-auto" : col.id === "price" ? "ml-auto" : ""}`
                              }
                            />
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  );
                })
              ) : table.getRowModel().rows.length === 0 ? (
                <TableRow className="border-0 hover:bg-transparent">
                  <TableCell
                    colSpan={visibleLeafColumnsCount || columns.length}
                    className="py-12 text-center text-slate-500"
                  >
                    {emptyMessage}
                  </TableCell>
                </TableRow>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <TableRow key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <div className="flex w-full max-h-[50px] items-center justify-between gap-3 rounded-b-[16px] border-t border-[#F1F5F9] px-4 py-1">
          <p className="flex-1 truncate text-[13px] leading-none text-[#64748b]">
            {useSkeletonBody ? (
              <span className="inline-flex items-center gap-2">
                <span className="inline-block h-3 w-3 shrink-0 animate-pulse rounded-full bg-slate-300" />
                Cargando resultados…
              </span>
            ) : (
              <>
                Mostrando{" "}
                <span className="font-medium tabular-nums">
                  {from}-{to}
                </span>{" "}
                de{" "}
                <span className="font-medium tabular-nums">
                  {serverPagination.totalCount}
                </span>{" "}
                resultados
              </>
            )}
          </p>

          <div className="flex flex-1 justify-center flex-nowrap items-center gap-2">
            <>
              <button
                type="button"
                onClick={() => serverPagination.onPageChange(currentPage - 1)}
                disabled={!canPrev || isLoading}
                aria-label="Anterior"
                className="flex h-9 items-center gap-2 rounded-[8px] px-3 text-[13px] font-semibold text-[#64748b] transition-colors hover:bg-[#f1f5f9] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
              >
                <ChevronLeft className="h-4 w-4 text-[#94a3b8]" strokeWidth={2} />
                <span>Anterior</span>
              </button>

              <div className="flex items-center gap-1">
                {getPageItems().map((item, idx) => {
                  if (item === "ellipsis") {
                    return (
                      <span
                        key={`ellipsis-${idx}`}
                        className="px-1 text-[14px] text-slate-400"
                      >
                        ...
                      </span>
                    );
                  }

                  const isActive = item === currentPage;

                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => serverPagination.onPageChange(item)}
                      aria-current={isActive ? "page" : undefined}
                      className={`flex h-9 w-9 items-center justify-center rounded-[8px] text-[14px] font-semibold transition-colors ${
                        isActive
                          ? "bg-[#00E5FF] text-white"
                          : "bg-transparent text-[#64748b] hover:bg-[#f1f5f9]"
                      } ${isLoading ? "cursor-not-allowed opacity-60" : ""}`}
                      disabled={isLoading}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => serverPagination.onPageChange(currentPage + 1)}
                disabled={!canNext || isLoading}
                aria-label="Siguiente"
                className="flex h-9 items-center gap-2 rounded-[8px] px-3 text-[13px] font-semibold text-[#64748b] transition-colors hover:bg-[#f1f5f9] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
              >
                <span>Siguiente</span>
                <ChevronRight className="h-4 w-4 text-[#94a3b8]" strokeWidth={2} />
              </button>
            </>
          </div>

          <div className="flex flex-1 justify-end items-center">
            <label className="flex items-center gap-2 text-[13px] text-slate-600">
              <span className="hidden sm:inline">Filas</span>
              <details className="relative" ref={rowsPageSizeDetailsRef}>
                <summary
                  className="list-none flex h-9 cursor-pointer items-center justify-between gap-2 rounded-[12px] border border-[#E2E8F0] bg-white px-3 text-[13px] text-slate-800 outline-none focus-visible:ring-2 focus-visible:ring-primary/20 [&::-webkit-details-marker]:hidden"
                  aria-label="Filas por página"
                >
                  <span className="tabular-nums">{serverPagination.pageSize}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-[#94a3b8]" strokeWidth={2} />
                </summary>

                <div className="absolute bottom-full right-0 z-30 mb-2 w-28 overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white shadow-lg">
                  {pageSizeOptions.map((n) => {
                    const isActive = n === serverPagination.pageSize;
                    return (
                      <button
                        key={n}
                        type="button"
                        className={`w-full px-3 py-2 text-left text-[13px] transition-colors ${
                          isActive
                            ? "bg-[#00E5FF]/10 text-slate-900"
                            : "text-slate-700 hover:bg-slate-50"
                        }`}
                        onClick={() => {
                          serverPagination.onPageSizeChange(n);
                          if (rowsPageSizeDetailsRef.current) rowsPageSizeDetailsRef.current.open = false;
                        }}
                      >
                        {n}
                      </button>
                    );
                  })}
                </div>
              </details>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
