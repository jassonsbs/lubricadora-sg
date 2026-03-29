"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Eye, MoreVertical, User } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { ReusableDataTable } from "@/components/reusable-data-table";
import { listVehiclesTable, type VehicleTableRow } from "@/services/vehiculo.service";

const ROW_ACTIONS_MENU_MIN_W = 200;

const ROW_ACTION_MENU_BTN =
  "flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm font-bold text-slate-700 outline-none transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900 active:bg-slate-100/80";

function RowActionsMenu({ row }: { row: VehicleTableRow }) {
  const menuId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuPanelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });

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
                href={`/vehiculos/${row.id}`}
                className={ROW_ACTION_MENU_BTN}
                role="menuitem"
                onClick={() => setOpen(false)}
              >
                <Eye className="h-4 w-4 shrink-0 text-slate-500" strokeWidth={1.75} aria-hidden />
                Ver vehículo
              </Link>
              <Link
                href={`/clientes/${row.customerId}`}
                className={ROW_ACTION_MENU_BTN}
                role="menuitem"
                onClick={() => setOpen(false)}
              >
                <User className="h-4 w-4 shrink-0 text-slate-500" strokeWidth={1.75} aria-hidden />
                Ver cliente
              </Link>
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
          aria-label={`Acciones para ${row.plate}`}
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
    </div>
  );
}

const headerMuted = "whitespace-nowrap leading-none font-semibold text-[#64748b]";
const cellText = "text-[14px] text-[#1e293b]";

const columns: ColumnDef<VehicleTableRow>[] = [
  {
    accessorKey: "plate",
    meta: { headerLabel: "Placa" },
    header: () => <div className={headerMuted}>Placa</div>,
    cell: ({ row }) => (
      <div>
        <div className={`font-semibold tabular-nums ${cellText}`}>{row.original.plate}</div>
        {row.original.alias ? (
          <div className="mt-0.5 text-xs text-brand-inkMuted">{row.original.alias}</div>
        ) : null}
      </div>
    ),
  },
  {
    accessorKey: "customerName",
    meta: { headerLabel: "Cliente" },
    header: () => <div className={headerMuted}>Cliente</div>,
    cell: ({ row }) => (
      <Link
        href={`/clientes/${row.original.customerId}`}
        className={`font-medium text-primary underline-offset-2 hover:underline ${cellText}`}
      >
        {row.original.customerName}
      </Link>
    ),
  },
  {
    accessorKey: "modelLabel",
    meta: { headerLabel: "Vehículo" },
    header: () => <div className={headerMuted}>Vehículo</div>,
    cell: ({ row }) => <div className={cellText}>{row.original.modelLabel}</div>,
  },
  {
    accessorKey: "year",
    meta: { headerLabel: "Año" },
    header: () => <div className={headerMuted}>Año</div>,
    cell: ({ row }) => (
      <div className={`${cellText} tabular-nums`}>{row.original.year ?? "—"}</div>
    ),
  },
  {
    accessorKey: "color",
    meta: { headerLabel: "Color" },
    header: () => <div className={headerMuted}>Color</div>,
    cell: ({ row }) => <div className={cellText}>{row.original.color ?? "—"}</div>,
  },
  {
    accessorKey: "currentMileage",
    meta: { headerLabel: "Km" },
    header: () => <div className={headerMuted}>Km</div>,
    cell: ({ row }) => (
      <div className={`${cellText} tabular-nums`}>
        {row.original.currentMileage != null
          ? `${row.original.currentMileage.toLocaleString("es-EC")} km`
          : "—"}
      </div>
    ),
  },
  {
    id: "taxi",
    meta: { headerLabel: "Taxi" },
    header: () => <div className={headerMuted}>Taxi</div>,
    cell: ({ row }) =>
      row.original.isTaxi ? (
        <span className="inline-flex rounded-md bg-amber-100/90 px-2 py-0.5 text-xs font-semibold text-amber-900">
          Sí
        </span>
      ) : (
        <span className={cellText}>—</span>
      ),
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

export function VehiculosTable() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [data, setData] = useState<{ rows: VehicleTableRow[]; total: number }>({
    rows: [],
    total: 0,
  });
  const [isFetching, setIsFetching] = useState(true);
  const fetchTicketRef = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 320);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    const t = setTimeout(() => setPage(1), 0);
    return () => clearTimeout(t);
  }, [debouncedSearch]);

  const load = useCallback(() => {
    const ticket = ++fetchTicketRef.current;
    setIsFetching(true);
    void (async () => {
      try {
        const res = await listVehiclesTable({
          page,
          pageSize,
          search: debouncedSearch,
        });
        if (ticket !== fetchTicketRef.current) return;
        setData(res);
      } finally {
        if (ticket === fetchTicketRef.current) setIsFetching(false);
      }
    })();
  }, [page, pageSize, debouncedSearch]);

  useEffect(() => {
    load();
  }, [load]);

  const exportCsv = useCallback(() => {
    const escapeCell = (value: unknown) => {
      const str = value === null || value === undefined ? "" : String(value);
      return `"${str.replaceAll('"', '""')}"`;
    };
    const headers = ["Placa", "Alias", "Cliente", "Vehículo", "Año", "Color", "Km", "Taxi"];
    const csv = [
      headers.map(escapeCell).join(";"),
      ...data.rows.map((r) =>
        [
          r.plate,
          r.alias ?? "",
          r.customerName,
          r.modelLabel,
          r.year ?? "",
          r.color ?? "",
          r.currentMileage ?? "",
          r.isTaxi ? "Sí" : "No",
        ]
          .map(escapeCell)
          .join(";"),
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vehiculos_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }, [data.rows]);

  return (
    <ReusableDataTable<VehicleTableRow>
      data={data.rows}
      columns={columns}
      getRowId={(r) => r.id}
      isLoading={isFetching}
      loadingVariant="skeletonBody"
      skeletonRowCount={pageSize}
      onRefresh={load}
      onExport={exportCsv}
      emptyMessage="No hay vehículos que coincidan con la búsqueda."
      toolbarVariant="inventoryDense"
      enableClearSearch
      serverSearch={{
        enabled: true,
        value: search,
        onChange: setSearch,
        placeholder: "Buscar por placa, cliente, marca, modelo o alias…",
      }}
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
