"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { IdKind } from "@prisma/client";
import { useCallback, useEffect, useState, useTransition } from "react";

import { ReusableDataTable } from "@/components/reusable-data-table";
import { DATA_TABLE_CONTROL_BORDER_CLASSES } from "@/components/reusable-data-table";
import { listCustomersTable, type CustomerTableRow } from "@/services/cliente.service";

function idKindLabel(k: IdKind): string {
  if (k === "Cedula") return "Cédula";
  if (k === "Ruc") return "RUC";
  return k;
}

const columns: ColumnDef<CustomerTableRow>[] = [
  {
    id: "doc",
    header: "Documento",
    cell: ({ row }) => (
      <span className="tabular-nums">
        <span className="text-brand-inkMuted">{idKindLabel(row.original.idKind)}</span>{" "}
        {row.original.idNumber}
      </span>
    ),
  },
  { accessorKey: "fullName", header: "Nombre" },
  { accessorKey: "phone", header: "Teléfono" },
  { accessorKey: "email", header: "Correo" },
  { accessorKey: "customerType", header: "Tipo" },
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
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 320);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    const t = setTimeout(() => setPage(1), 0);
    return () => clearTimeout(t);
  }, [debouncedSearch, idKind]);

  const load = useCallback(() => {
    startTransition(async () => {
      const res = await listCustomersTable({
        page,
        pageSize,
        search: debouncedSearch,
        idKind,
      });
      setData(res);
    });
  }, [page, pageSize, debouncedSearch, idKind]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <ReusableDataTable<CustomerTableRow>
      data={data.rows}
      columns={columns}
      getRowId={(r) => String(r.id)}
      isLoading={pending}
      onRefresh={load}
      emptyMessage="No hay clientes que coincidan con la búsqueda."
      serverSearch={{
        enabled: true,
        value: search,
        onChange: setSearch,
        placeholder: "Buscar por nombre, documento, teléfono, correo…",
      }}
      toolbarExtras={
        <select
          value={idKind}
          onChange={(e) =>
            setIdKind((e.target.value === "ALL" ? "ALL" : e.target.value) as IdKind | "ALL")
          }
          className={`${DATA_TABLE_CONTROL_BORDER_CLASSES} w-[190px] bg-white px-4 text-sm text-brand-inkStrong`}
          aria-label="Filtrar por tipo de documento"
        >
          <option value="ALL">Todos los documentos</option>
          <option value="Cedula">Cédula</option>
          <option value="Ruc">RUC</option>
        </select>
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
