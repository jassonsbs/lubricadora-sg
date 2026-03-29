"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { IdKind } from "@prisma/client";
import { Eye, FilterX, ListFilter, MoreVertical, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { ConfirmDeleteCustomerModal } from "./confirm-delete-customer-modal";
import {
  DATA_TABLE_TOOLBAR_SUMMARY_INVENTORY_DENSE,
  ReusableDataTable,
} from "@/components/reusable-data-table";
import { Select } from "@/components/ui/select";
import { listCustomersTable, type CustomerTableRow } from "@/services/cliente.service";

function idKindLabel(k: IdKind): string {
  if (k === "Cedula") return "Cédula";
  if (k === "Ruc") return "RUC";
  return k;
}

const ROW_ACTIONS_MENU_MIN_W = 200;

const ROW_ACTION_MENU_BTN =
  "flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm font-bold text-slate-700 outline-none transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900 active:bg-slate-100/80";

const ROW_ACTION_MENU_DELETE_BTN =
  "group/delete flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-left text-sm font-bold text-rose-700 outline-none " +
  "transition-all duration-150 ease-out " +
  "hover:bg-rose-100/85 hover:text-rose-950 hover:shadow-sm " +
  "active:scale-[0.99] active:bg-rose-100/70 " +
  "disabled:pointer-events-none disabled:opacity-50 disabled:hover:bg-transparent";

const ClientesTableReloadContext = createContext<(() => void) | undefined>(undefined);

function RowActionsMenu({ row }: { row: CustomerTableRow }) {
  const reloadTable = useContext(ClientesTableReloadContext);
  const menuId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuPanelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const [deleteOpen, setDeleteOpen] = useState(false);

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
                href={`/clientes/${row.id}`}
                className={ROW_ACTION_MENU_BTN}
                role="menuitem"
                onClick={() => setOpen(false)}
              >
                <Eye className="h-4 w-4 shrink-0 text-slate-500" strokeWidth={1.75} aria-hidden />
                Ver
              </Link>
              <Link
                href={`/clientes/${row.id}/editar?from=list`}
                className={ROW_ACTION_MENU_BTN}
                role="menuitem"
                onClick={() => setOpen(false)}
              >
                <Pencil className="h-4 w-4 shrink-0 text-slate-500" strokeWidth={1.75} aria-hidden />
                Editar
              </Link>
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
                Eliminar cliente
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
          aria-label={`Acciones para ${row.fullName}`}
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

      <ConfirmDeleteCustomerModal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        customerId={row.id}
        customerName={row.fullName}
        onDeleted={() => reloadTable?.()}
      />
    </div>
  );
}

const headerMuted = "whitespace-nowrap leading-none font-semibold text-[#64748b]";
const cellText = "text-[14px] text-[#1e293b]";

const columns: ColumnDef<CustomerTableRow>[] = [
  {
    accessorKey: "fullName",
    meta: { headerLabel: "Nombre" },
    header: () => <div className={headerMuted}>Nombre</div>,
    cell: ({ row }) => (
      <div className={`font-semibold ${cellText}`}>{row.original.fullName}</div>
    ),
  },
  {
    id: "doc",
    meta: { headerLabel: "Documento" },
    header: () => <div className={headerMuted}>Documento</div>,
    cell: ({ row }) => (
      <div className={`${cellText} tabular-nums`}>
        <span className="text-[#64748b]">{idKindLabel(row.original.idKind)}</span>{" "}
        <span className="font-medium">{row.original.idNumber}</span>
      </div>
    ),
  },
  {
    accessorKey: "phone",
    meta: { headerLabel: "Teléfono" },
    header: () => <div className={headerMuted}>Teléfono</div>,
    cell: ({ row }) => <div className={cellText}>{row.original.phone}</div>,
  },
  {
    accessorKey: "email",
    meta: { headerLabel: "Correo" },
    header: () => <div className={headerMuted}>Correo</div>,
    cell: ({ row }) => (
      <div className={cellText}>{row.original.email ?? "—"}</div>
    ),
  },
  {
    accessorKey: "city",
    meta: { headerLabel: "Ciudad" },
    header: () => <div className={headerMuted}>Ciudad</div>,
    cell: ({ row }) => <div className={cellText}>{row.original.city ?? "—"}</div>,
  },
  {
    accessorKey: "customerType",
    meta: { headerLabel: "Tipo" },
    header: () => <div className={headerMuted}>Tipo</div>,
    cell: ({ row }) => <div className={cellText}>{row.original.customerType}</div>,
  },
  {
    id: "actions",
    meta: { headerLabel: "Acciones" },
    header: () => (
      <div className="w-full whitespace-nowrap text-center font-semibold leading-none text-[#64748b]">
        Acciones
      </div>
    ),
    enableSorting: false,
    enableHiding: false,
    cell: ({ row }) => <RowActionsMenu row={row.original} />,
  },
];

const ID_KIND_SELECT_OPTIONS = [
  { value: "ALL", label: "Todos los documentos" },
  { value: "Cedula", label: "Cédula" },
  { value: "Ruc", label: "RUC" },
];

export function ClientesTable() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [idKind, setIdKind] = useState<IdKind | "ALL">("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [data, setData] = useState<{ rows: CustomerTableRow[]; total: number }>({
    rows: [],
    total: 0,
  });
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
    const t = setTimeout(() => setDebouncedSearch(search), 320);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    const t = setTimeout(() => setPage(1), 0);
    return () => clearTimeout(t);
  }, [debouncedSearch, idKind]);

  const load = useCallback(() => {
    const ticket = ++fetchTicketRef.current;
    setIsFetching(true);
    void (async () => {
      try {
        const res = await listCustomersTable({
          page,
          pageSize,
          search: debouncedSearch,
          idKind,
        });
        if (ticket !== fetchTicketRef.current) return;
        setData(res);
      } finally {
        if (ticket === fetchTicketRef.current) setIsFetching(false);
      }
    })();
  }, [page, pageSize, debouncedSearch, idKind]);

  useEffect(() => {
    load();
  }, [load]);

  const exportCsv = useCallback(() => {
    const escapeCell = (value: unknown) => {
      const str = value === null || value === undefined ? "" : String(value);
      return `"${str.replaceAll('"', '""')}"`;
    };
    const headers = [
      "Tipo documento",
      "Número",
      "Nombre",
      "Teléfono",
      "Correo",
      "Ciudad",
      "Tipo cliente",
    ];
    const csv = [
      headers.map(escapeCell).join(";"),
      ...data.rows.map((r) =>
        [
          idKindLabel(r.idKind),
          r.idNumber,
          r.fullName,
          r.phone,
          r.email ?? "",
          r.city ?? "",
          r.customerType,
        ]
          .map(escapeCell)
          .join(";"),
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `clientes_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }, [data.rows]);

  const filterActive = idKind !== "ALL";

  return (
    <ClientesTableReloadContext.Provider value={load}>
    <ReusableDataTable<CustomerTableRow>
      data={data.rows}
      columns={columns}
      getRowId={(r) => String(r.id)}
      isLoading={isFetching}
      loadingVariant="skeletonBody"
      skeletonRowCount={pageSize}
      onRefresh={load}
      onExport={exportCsv}
      emptyMessage="No hay clientes que coincidan con los filtros."
      toolbarVariant="inventoryDense"
      enableClearSearch={false}
      serverSearch={{
        enabled: true,
        value: search,
        onChange: setSearch,
        placeholder: "Buscar por nombre, documento, teléfono, correo, ciudad…",
      }}
      toolbarExtras={
        <div className="flex shrink-0 items-center gap-2">
          <details ref={filtersDetailsRef} className="relative">
            <summary
              className={DATA_TABLE_TOOLBAR_SUMMARY_INVENTORY_DENSE}
              aria-label="Filtros"
              title="Filtros: tipo de documento"
            >
              <ListFilter className="mr-2 shrink-0" size={20} strokeWidth={1.75} />
              <span className="whitespace-nowrap">Filtros</span>
            </summary>
            <div className="absolute left-0 top-full z-50 mt-2 w-[min(100vw-1.5rem,380px)] rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
              <div className="flex flex-col gap-1">
                <span className="text-sm font-semibold text-brand-ink">Tipo de documento</span>
                <Select
                  options={ID_KIND_SELECT_OPTIONS}
                  value={idKind}
                  onChange={(v) => setIdKind((v === "ALL" ? "ALL" : v) as IdKind | "ALL")}
                  placeholder="Todos los documentos"
                  ariaLabel="Filtrar por tipo de documento"
                />
              </div>
            </div>
          </details>

          {filterActive ? (
            <button
              type="button"
              className={
                "flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-sm font-semibold text-brand-ink shadow-sm outline-none " +
                "transition-all duration-150 ease-out " +
                "hover:border-slate-300 hover:bg-slate-50 active:scale-[0.95] active:bg-slate-100/90 " +
                "focus-visible:ring-2 focus-visible:ring-primary/35 focus-visible:ring-offset-2"
              }
              aria-label="Quitar filtro de tipo de documento"
              title="Mostrar todos los documentos"
              onClick={() => {
                setIdKind("ALL");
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
    </ClientesTableReloadContext.Provider>
  );
}
