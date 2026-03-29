"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { ReusableDataTable } from "@/components/reusable-data-table";
import { yearRangeLabel } from "@/lib/car-model-years";
import { listCarModelMastersTable, type CarModelMasterTableRow } from "@/services/modelo.service";

const headerMuted = "whitespace-nowrap leading-none font-semibold text-[#64748b]";
const cellText = "text-[14px] text-[#1e293b]";

const columns: ColumnDef<CarModelMasterTableRow>[] = [
  {
    accessorKey: "brandName",
    meta: { headerLabel: "Marca" },
    header: () => <div className={headerMuted}>Marca</div>,
    cell: ({ row }) => <div className={`font-semibold ${cellText}`}>{row.original.brandName}</div>,
  },
  {
    accessorKey: "model",
    meta: { headerLabel: "Modelo" },
    header: () => <div className={headerMuted}>Modelo</div>,
    cell: ({ row }) => <div className={cellText}>{row.original.model}</div>,
  },
  {
    id: "range",
    meta: { headerLabel: "Años" },
    header: () => <div className={headerMuted}>Años</div>,
    cell: ({ row }) => (
      <div className={`${cellText} tabular-nums`}>
        {yearRangeLabel(row.original.yearStart, row.original.yearEnd)}
      </div>
    ),
  },
  {
    accessorKey: "displacementCc",
    meta: { headerLabel: "Cilindraje" },
    header: () => <div className={headerMuted}>Cilindraje</div>,
    cell: ({ row }) => (
      <div className={`${cellText} tabular-nums`}>
        {row.original.displacementCc != null ? `${row.original.displacementCc} cc` : "—"}
      </div>
    ),
  },
  {
    accessorKey: "engineCode",
    meta: { headerLabel: "Motor" },
    header: () => <div className={headerMuted}>Motor</div>,
    cell: ({ row }) => <div className={`${cellText} font-mono`}>{row.original.engineCode ?? "—"}</div>,
  },
  {
    accessorKey: "viscosityCode",
    meta: { headerLabel: "Viscosidad" },
    header: () => <div className={headerMuted}>Viscosidad</div>,
    cell: ({ row }) => <div className={cellText}>{row.original.viscosityCode}</div>,
  },
  {
    accessorKey: "brakeFluidCode",
    meta: { headerLabel: "Frenos" },
    header: () => <div className={headerMuted}>Frenos</div>,
    cell: ({ row }) => <div className={cellText}>{row.original.brakeFluidCode ?? "—"}</div>,
  },
  {
    accessorKey: "oilFilterOemReference",
    meta: { headerLabel: "Filtro (OEM)" },
    header: () => <div className={headerMuted}>Filtro (OEM)</div>,
    cell: ({ row }) => (
      <div className={`${cellText} font-mono`}>{row.original.oilFilterOemReference ?? "—"}</div>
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
    cell: ({ row }) => (
      <div className="flex justify-center">
        <Link
          href={`/taller`}
          className="inline-flex h-8 items-center gap-2 rounded-lg border border-slate-200/90 bg-white px-3 text-xs font-semibold text-brand-ink shadow-sm transition-colors hover:border-slate-300 hover:bg-slate-50 active:bg-slate-100/80"
          title="Usar este catálogo en el taller"
        >
          <ExternalLink className="h-3.5 w-3.5 text-brand-inkMuted" strokeWidth={1.75} aria-hidden />
          Ver en taller
        </Link>
      </div>
    ),
  },
];

export function ModelosTable() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [data, setData] = useState<{ rows: CarModelMasterTableRow[]; total: number }>({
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
        const res = await listCarModelMastersTable({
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
    const headers = [
      "Marca",
      "Modelo",
      "Años (catálogo)",
      "Cilindraje",
      "Motor",
      "Viscosidad",
      "Frenos",
      "Bujía",
      "Batería",
      "Filtro OEM",
    ];
    const csv = [
      headers.map(escapeCell).join(";"),
      ...data.rows.map((r) =>
        [
          r.brandName,
          r.model,
          yearRangeLabel(r.yearStart, r.yearEnd),
          r.displacementCc ?? "",
          r.engineCode ?? "",
          r.viscosityCode,
          r.brakeFluidCode ?? "",
          r.sparkPlugReference ?? "",
          r.batteryGroupSize ?? "",
          r.oilFilterOemReference ?? "",
        ]
          .map(escapeCell)
          .join(";"),
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `catalogo_modelos_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }, [data.rows]);

  return (
    <ReusableDataTable<CarModelMasterTableRow>
      data={data.rows}
      columns={columns}
      getRowId={(r) => r.id}
      isLoading={isFetching}
      loadingVariant="skeletonBody"
      skeletonRowCount={pageSize}
      onRefresh={load}
      onExport={exportCsv}
      emptyMessage="No hay modelos que coincidan con la búsqueda."
      toolbarVariant="inventoryDense"
      enableClearSearch
      serverSearch={{
        enabled: true,
        value: search,
        onChange: setSearch,
        placeholder: "Buscar por marca, modelo, motor, viscosidad, filtro…",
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

