"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Banknote, History, Landmark, PencilLine, Plus, RefreshCw, Save, Search, UserRound } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { ReusableDataTable } from "@/components/reusable-data-table";
import { Button } from "@/components/ui/button";
import { ComboboxSelect, type ComboOption } from "@/components/ui/combobox-select";
import { Modal } from "@/components/ui/modal";
import { Select, type SelectOption } from "@/components/ui/select";
import { cn } from "@/lib/utils";

type VehicleSize = "SMALL" | "MEDIUM" | "LARGE";
type Period = "WEEK" | "MONTH";
type RenewPaymentMethod = "CASH" | "TRANSFER";

const inputClassName =
  "h-11 w-full rounded-xl border border-slate-200/90 bg-slate-50/80 px-3 text-sm text-brand-inkStrong placeholder:text-brand-inkSubtle outline-none focus:border-slate-300 focus:bg-white focus:ring-2 focus:ring-primary/20";

const requiredMark = <span className="ml-1 text-red-500" aria-hidden>*</span>;

const CAR_COLOR_OPTIONS = [
  "",
  "Blanco",
  "Negro",
  "Gris",
  "Plata",
  "Azul",
  "Rojo",
  "Verde",
  "Amarillo",
  "Naranja",
  "Café",
  "Beige",
  "Dorado",
  "Bronce",
  "Morado",
  "Vino",
  "Celeste",
  "Turquesa",
  "Fucsia",
  "Cobre",
  "Otro",
] as const;

const COLOR_COMBO_OPTIONS: ComboOption[] = CAR_COLOR_OPTIONS.map((c) => ({
  value: c,
  label: c ? c : "Sin especificar",
}));

const SIZE_SELECT_OPTIONS: SelectOption[] = [
  { value: "SMALL", label: "Pequeño" },
  { value: "MEDIUM", label: "Mediano" },
  { value: "LARGE", label: "Grande" },
];

type MensualistaRow = {
  vehicle: {
    id: number;
    plate: string;
    size: VehicleSize;
    brand: string | null;
    model: string | null;
    color: string | null;
  };
  customer: {
    id: number;
    fullName: string;
    phone: string | null;
    email: string | null;
  };
  activeSubscription: {
    id: number;
    startsAt: string;
    endsAt: string;
    status: "ACTIVE" | "EXPIRED" | "CANCELLED" | "PAUSED";
    ratePlanId: number;
  } | null;
};

type MensualistasResponse = {
  ok: boolean;
  error?: string;
  mensualistas?: MensualistaRow[];
};

type HistorialPagoItem = {
  kind: "parking" | "subscription";
  id: string;
  createdAt: string;
  amountUsd: number;
  method: string;
  currency: string;
  reference: string | null;
  detail: string;
};

const MENSUALISTA_PLATE_RE = /^[A-Z]{3}[0-9]{4}$/;

/** Solo 3 letras A–Z y luego 4 dígitos (máx. 7 caracteres). Ignora guiones, espacios y caracteres no válidos. */
function normalizePlateInput(v: string): string {
  const u = v.toUpperCase();
  let letters = "";
  let digits = "";
  for (let i = 0; i < u.length; i++) {
    const ch = u[i]!;
    if (letters.length < 3) {
      if (/[A-Z]/.test(ch)) letters += ch;
      continue;
    }
    if (digits.length < 4 && /[0-9]/.test(ch)) digits += ch;
  }
  return letters + digits;
}

function isValidMensualistaPlate(plate: string): boolean {
  return MENSUALISTA_PLATE_RE.test(plate);
}

function normalizePhoneDigitsInput(v: string): string {
  return v.replace(/\D/g, "");
}

/** Vacío es válido (el formulario exige teléfono o email); si hay texto, debe ser un correo razonable. */
function isValidOptionalEmail(trimmed: string): boolean {
  if (!trimmed) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

function ecuadorDayIndex(ms: number): number {
  // Ecuador continental: UTC-05 fijo.
  return Math.floor((ms - 5 * 60 * 60 * 1000) / (24 * 60 * 60 * 1000));
}

function daysRemainingLabel(endsAtIso: string, nowMs: number): string {
  const endMs = new Date(endsAtIso).getTime();
  const days = ecuadorDayIndex(endMs) - ecuadorDayIndex(nowMs);
  if (days < 0) return `Vencida hace ${Math.abs(days)} día(s)`;
  if (days === 0) return "Vence hoy";
  return `Vence en ${days} día(s)`;
}

function sizeLabel(size: VehicleSize): string {
  if (size === "SMALL") return "Pequeño";
  if (size === "LARGE") return "Grande";
  return "Mediano";
}

function moneyUsd(value: number): string {
  return new Intl.NumberFormat("es-EC", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function paymentMethodLabel(method: string): string {
  if (method === "CASH") return "Efectivo";
  if (method === "TRANSFER") return "Transferencia";
  if (method === "CARD") return "Tarjeta";
  return method;
}

function historialKindLabel(kind: HistorialPagoItem["kind"]): string {
  if (kind === "parking") return "Salida / estadía";
  return "Suscripción";
}

function dtHistorial(iso: string): string {
  return new Date(iso).toLocaleString("es-EC", { dateStyle: "short", timeStyle: "short" });
}

export function GarajeMensualistasView() {
  const [q, setQ] = useState("");
  const [tablePage, setTablePage] = useState(1);
  const [tablePageSize, setTablePageSize] = useState(10);
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<MensualistaRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [selectedPlate, setSelectedPlate] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [createOpen, setCreateOpen] = useState(false);

  const [form, setForm] = useState({
    plate: "",
    fullName: "",
    phone: "",
    email: "",
    size: "MEDIUM" as VehicleSize,
    brand: "",
    model: "",
    color: "",
  });

  const [editOpen, setEditOpen] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [createEmailError, setCreateEmailError] = useState<string | null>(null);
  const [editEmailError, setEditEmailError] = useState<string | null>(null);
  const historialSectionRef = useRef<HTMLElement>(null);
  const [historialPlate, setHistorialPlate] = useState("");
  const [historialItems, setHistorialItems] = useState<HistorialPagoItem[]>([]);
  const [historialLoading, setHistorialLoading] = useState(false);
  const [historialError, setHistorialError] = useState<string | null>(null);
  const [renewPayOpen, setRenewPayOpen] = useState(false);
  const [renewPayPlate, setRenewPayPlate] = useState("");
  const [renewPayMethod, setRenewPayMethod] = useState<RenewPaymentMethod>("CASH");
  const [renewPayReference, setRenewPayReference] = useState("");
  const [editForm, setEditForm] = useState({
    plate: "",
    fullName: "",
    phone: "",
    email: "",
    size: "MEDIUM" as VehicleSize,
    brand: "",
    model: "",
    color: "",
  });

  async function loadMensualistas(search = q) {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("q", search.trim());
      const res = await fetch(`/api/garaje/mensualistas?${params.toString()}`);
      const data = (await res.json()) as MensualistasResponse;
      if (!data.ok) {
        setError(data.error ?? "No se pudo cargar mensualistas.");
        return;
      }
      const list = data.mensualistas ?? [];
      setRows(list);
      setTablePage(1);
      if (!selectedPlate && list[0]?.vehicle.plate) {
        setSelectedPlate(list[0].vehicle.plate);
      }
    } catch {
      setError("Error de red cargando mensualistas.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadMensualistas();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 60000);
    return () => window.clearInterval(t);
  }, []);

  async function saveMensualista(payload: {
    plate: string;
    fullName: string;
    phone?: string;
    email?: string;
    size: VehicleSize;
    brand?: string;
    model?: string;
    color?: string;
  }): Promise<boolean> {
    setError(null);
    setSuccess(null);
    setActionLoading(true);
    try {
      const res = await fetch("/api/garaje/mensualistas", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { ok: boolean; error?: string; mensualista?: MensualistaRow };
      if (!data.ok) {
        setError(data.error ?? "No se pudo guardar el mensualista.");
        return false;
      }
      setSuccess("Cliente + vehículo guardados correctamente.");
      const plate = data.mensualista?.vehicle.plate ?? payload.plate;
      setSelectedPlate(plate);
      await loadMensualistas();
      return true;
    } catch {
      setError("Error de red al guardar.");
      return false;
    } finally {
      setActionLoading(false);
    }
  }

  async function submitCreate() {
    const plateNorm = normalizePlateInput(form.plate);
    if (!form.plate.trim() || !form.fullName.trim() || (!form.phone.trim() && !form.email.trim())) {
      setError("Completa placa, nombre y al menos teléfono o email.");
      return;
    }
    if (!isValidMensualistaPlate(plateNorm)) {
      setError("La placa debe ser 3 letras y 4 números (ej. AAA1111).");
      return;
    }
    const emailTrim = form.email.trim();
    if (!isValidOptionalEmail(emailTrim)) {
      setCreateEmailError("Ingresa un correo electrónico válido.");
      setError("Ingresa un correo electrónico válido.");
      return;
    }
    const ok = await saveMensualista({
      plate: plateNorm,
      fullName: form.fullName.trim(),
      phone: form.phone.trim() || undefined,
      email: emailTrim || undefined,
      size: form.size,
      brand: form.brand.trim() || undefined,
      model: form.model.trim() || undefined,
      color: form.color.trim() || undefined,
    });
    if (!ok) return;
    setCreateEmailError(null);
    setCreateOpen(false);
    setForm({
      plate: "",
      fullName: "",
      phone: "",
      email: "",
      size: "MEDIUM",
      brand: "",
      model: "",
      color: "",
    });
  }

  async function renew(
    period: Period,
    plate: string,
    paymentMethod: RenewPaymentMethod,
    transferReference: string,
  ) {
    setError(null);
    setSuccess(null);
    if (!plate.trim()) {
      setError("Placa inválida.");
      return;
    }
    if (paymentMethod === "TRANSFER" && !transferReference.trim()) {
      setError("Ingresa el número de comprobante para transferencia.");
      return;
    }
    setActionLoading(true);
    try {
      const res = await fetch("/api/garaje/suscripciones/renovar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          plate: plate.trim(),
          period,
          paymentMethod,
          ...(paymentMethod === "TRANSFER" && transferReference.trim()
            ? { reference: transferReference.trim() }
            : {}),
        }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string; action?: string };
      if (!data.ok) {
        setError(data.error ?? "No se pudo renovar suscripción.");
        return;
      }
      setSuccess(
        data.action === "extended"
          ? "Suscripción renovada (extendida) correctamente."
          : "Suscripción creada correctamente.",
      );
      setRenewPayOpen(false);
      setRenewPayReference("");
      await loadMensualistas();
    } catch {
      setError("Error de red al renovar suscripción.");
    } finally {
      setActionLoading(false);
    }
  }

  const historialPlateOptions = useMemo<SelectOption[]>(
    () => [
      { value: "", label: "Selecciona una placa…" },
      ...rows.map((r) => ({
        value: r.vehicle.plate,
        label: `${r.vehicle.plate} · ${r.customer.fullName}`,
      })),
    ],
    [rows],
  );

  const paginatedRows = useMemo(() => {
    const start = (tablePage - 1) * tablePageSize;
    return rows.slice(start, start + tablePageSize);
  }, [rows, tablePage, tablePageSize]);

  useEffect(() => {
    const maxPage = Math.max(1, Math.ceil(rows.length / tablePageSize) || 1);
    if (tablePage > maxPage) setTablePage(maxPage);
  }, [rows.length, tablePageSize, tablePage]);

  async function loadHistorialPagos(plate: string) {
    if (!plate.trim()) {
      setHistorialItems([]);
      setHistorialError(null);
      return;
    }
    setHistorialLoading(true);
    setHistorialError(null);
    try {
      const res = await fetch(
        `/api/garaje/mensualistas/historial-pagos?plate=${encodeURIComponent(plate.trim())}`,
      );
      const raw = await res.text();
      let data: { ok?: boolean; error?: string; items?: HistorialPagoItem[] };
      try {
        data = JSON.parse(raw) as typeof data;
      } catch {
        setHistorialError(
          res.ok
            ? "Respuesta inválida del servidor al cargar el historial."
            : `Error del servidor (${res.status}).`,
        );
        setHistorialItems([]);
        return;
      }
      if (!res.ok || !data.ok) {
        setHistorialError(
          data.error ?? (res.ok ? "No se pudo cargar el historial." : `Error HTTP ${res.status}`),
        );
        setHistorialItems([]);
        return;
      }
      setHistorialItems(data.items ?? []);
    } catch {
      setHistorialError("No se pudo conectar con el servidor. Revisa tu red o vuelve a intentar.");
      setHistorialItems([]);
    } finally {
      setHistorialLoading(false);
    }
  }

  function scrollToHistorial() {
    window.setTimeout(() => {
      historialSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  }

  function openEdit(row: MensualistaRow) {
    setEditError(null);
    setEditEmailError(null);
    setEditForm({
      plate: normalizePlateInput(row.vehicle.plate),
      fullName: row.customer.fullName,
      phone: row.customer.phone ?? "",
      email: row.customer.email ?? "",
      size: row.vehicle.size,
      brand: row.vehicle.brand ?? "",
      model: row.vehicle.model ?? "",
      color: row.vehicle.color ?? "",
    });
    setEditOpen(true);
  }

  const mensualistasColumns: ColumnDef<MensualistaRow>[] = [
    {
      id: "plate",
      accessorFn: (r) => r.vehicle.plate,
      header: "Placa",
      meta: { headerLabel: "Placa" },
      cell: ({ row }) => (
        <span className="font-mono font-semibold tracking-wide">{row.original.vehicle.plate}</span>
      ),
    },
    {
      id: "customer",
      header: "Cliente",
      meta: { headerLabel: "Cliente" },
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-brand-inkStrong">{row.original.customer.fullName}</p>
          <p className="text-xs text-brand-inkMuted">
            {row.original.customer.phone ?? "—"} · {row.original.customer.email ?? "—"}
          </p>
        </div>
      ),
    },
    {
      id: "vehicle",
      header: "Vehículo",
      meta: { headerLabel: "Vehículo" },
      cell: ({ row }) => (
        <div className="text-xs">
          <p>
            {row.original.vehicle.brand ?? "—"} {row.original.vehicle.model ?? ""}
          </p>
          <p className="text-brand-inkMuted">
            {sizeLabel(row.original.vehicle.size)} · {row.original.vehicle.color ?? "sin color"}
          </p>
        </div>
      ),
    },
    {
      id: "vigencia",
      header: "Vigencia",
      meta: { headerLabel: "Vigencia" },
      cell: ({ row }) => {
        const sub = row.original.activeSubscription;
        if (!sub) {
          return <p className="text-xs font-medium text-red-700">Inactiva</p>;
        }
        const endIdx = ecuadorDayIndex(new Date(sub.endsAt).getTime());
        const nowIdx = ecuadorDayIndex(nowMs);
        const urgent = endIdx - nowIdx <= 3;
        return (
          <div className="text-xs">
            <p className={urgent ? "font-medium text-amber-700" : "font-medium text-emerald-700"}>
              {urgent ? "Por vencer" : "Activa"}
            </p>
            <p className={urgent ? "text-amber-700" : "text-brand-inkMuted"}>
              {daysRemainingLabel(sub.endsAt, nowMs)}
            </p>
          </div>
        );
      },
    },
    {
      id: "actions",
      header: "Acciones",
      meta: { headerLabel: "Acciones" },
      cell: ({ row }) => (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            className="h-8 px-3 text-xs"
            onClick={() => {
              setSelectedPlate(row.original.vehicle.plate);
              openEdit(row.original);
            }}
          >
            <PencilLine className="mr-1 h-3.5 w-3.5" />
            Editar
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="h-8 px-3 text-xs"
            onClick={() => {
              setHistorialPlate(row.original.vehicle.plate);
              void loadHistorialPagos(row.original.vehicle.plate);
              scrollToHistorial();
            }}
          >
            <History className="mr-1 h-3.5 w-3.5" />
            Historial
          </Button>
          <Button
            type="button"
            className="h-8 bg-emerald-500 px-3 text-xs text-brand-inkStrong hover:brightness-105 hover:shadow-md active:brightness-95"
            onClick={() => {
              setSelectedPlate(row.original.vehicle.plate);
              setRenewPayPlate(row.original.vehicle.plate);
              setRenewPayMethod("CASH");
              setRenewPayReference("");
              setRenewPayOpen(true);
            }}
            disabled={actionLoading}
          >
            Renovar
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl px-6 pb-16 pt-8 sm:px-8 sm:pb-24 sm:pt-12">
      <div className="space-y-6">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-50 ring-1 ring-slate-200/80 shadow-sm">
              <UserRound className="h-6 w-6 text-primary" strokeWidth={1.75} aria-hidden />
            </span>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl">Mensualistas</h1>
              <p className="mt-2 max-w-2xl text-slate-500">
                Alta/edición cliente + vehículo, gestión de suscripción y control de vencimientos.
              </p>
            </div>
          </div>
        </div>

        {error ? (
          <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200/80">
            {error}
          </p>
        ) : null}
        {success ? (
          <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 ring-1 ring-emerald-200/80">
            {success}
          </p>
        ) : null}

        <section className="mt-8 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
          <ReusableDataTable<MensualistaRow>
            data={paginatedRows}
            columns={mensualistasColumns}
            getRowId={(r) => String(r.vehicle.id)}
            isLoading={loading}
            loadingVariant="skeletonBody"
            skeletonMirror="mensualistas"
            emptyMessage="No hay resultados para el filtro actual."
            enableColumnVisibility={false}
            pageSizeOptions={[10, 25, 50, 100]}
            serverPagination={{
              enabled: true,
              currentPage: tablePage,
              pageSize: tablePageSize,
              totalCount: rows.length,
              onPageChange: setTablePage,
              onPageSizeChange: (size) => {
                setTablePageSize(size);
                setTablePage(1);
              },
            }}
            onRefresh={() => void loadMensualistas()}
            toolbarExtras={
              <div className="flex w-full min-w-0 flex-col gap-3 sm:flex-1 sm:flex-row sm:flex-wrap sm:items-center">
                <div className="relative min-w-0 flex-1 sm:min-w-[240px] sm:max-w-md">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-inkFaint" />
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void loadMensualistas();
                    }}
                    placeholder="Buscar por placa, nombre, teléfono o email"
                    className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-cian-electrico focus:ring-2 focus:ring-cian-electrico/20"
                    aria-label="Buscar mensualistas"
                  />
                </div>
                <Button type="button" variant="secondary" className="h-10 shrink-0" onClick={() => void loadMensualistas()}>
                  Buscar
                </Button>
                <Button
                  type="button"
                  className="h-10 shrink-0 gap-2"
                  onClick={() => {
                    setCreateEmailError(null);
                    setCreateOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  Añadir
                </Button>
              </div>
            }
          />
        </section>

        <section
          ref={historialSectionRef}
          className="mt-8 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6"
          aria-labelledby="historial-pagos-heading"
        >
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 flex-1">
              <h2
                id="historial-pagos-heading"
                className="text-lg font-semibold tracking-tight text-brand-inkStrong"
              >
                Historial de pagos
              </h2>
              <p className="mt-1 text-sm text-brand-inkMuted">
                Cobros por salida de estadía y renovaciones de suscripción registrados para la placa.
              </p>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:min-w-[280px] sm:flex-row sm:items-center">
              <div className="flex-1">
                <Select
                  ariaLabel="Placa para ver historial de pagos"
                  options={historialPlateOptions}
                  value={historialPlate}
                  onChange={(v) => {
                    setHistorialPlate(v);
                    if (v.trim()) void loadHistorialPagos(v);
                    else {
                      setHistorialItems([]);
                      setHistorialError(null);
                    }
                  }}
                  menuPlacement="auto"
                />
              </div>
              <Button
                type="button"
                variant="secondary"
                className="h-11 shrink-0 gap-1.5 px-3"
                disabled={!historialPlate.trim() || historialLoading}
                onClick={() => void loadHistorialPagos(historialPlate)}
              >
                <RefreshCw className={cn("h-3.5 w-3.5", historialLoading && "animate-spin")} />
                Actualizar
              </Button>
            </div>
          </div>

          {historialError ? (
            <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200/80">
              {historialError}
            </p>
          ) : null}

          {!historialPlate.trim() ? (
            <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50/80 px-4 py-6 text-center text-sm text-brand-inkMuted">
              Elige una placa en la lista o usa el botón <span className="font-medium text-brand-inkStrong">Historial</span>{" "}
              en una fila de la tabla.
            </p>
          ) : historialLoading ? (
            <p className="text-sm text-brand-inkMuted">Cargando historial…</p>
          ) : historialItems.length === 0 ? (
            <p className="text-sm text-brand-inkMuted">
              No hay pagos registrados para <span className="font-mono font-semibold">{historialPlate}</span> (cobros de
              salida o renovaciones).
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200/90">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/90 text-left text-xs font-semibold uppercase tracking-wide text-brand-inkMuted">
                    <th className="px-3 py-2.5">Fecha</th>
                    <th className="px-3 py-2.5">Tipo</th>
                    <th className="px-3 py-2.5">Concepto</th>
                    <th className="px-3 py-2.5 text-right">Monto</th>
                    <th className="px-3 py-2.5">Método</th>
                    <th className="px-3 py-2.5">Ref.</th>
                  </tr>
                </thead>
                <tbody>
                  {historialItems.map((row) => (
                    <tr key={`${row.kind}-${row.id}`} className="border-b border-slate-100 text-brand-ink">
                      <td className="whitespace-nowrap px-3 py-2.5 text-xs">{dtHistorial(row.createdAt)}</td>
                      <td className="px-3 py-2.5 text-xs">{historialKindLabel(row.kind)}</td>
                      <td className="max-w-[220px] px-3 py-2.5 text-xs">{row.detail}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold tabular-nums">
                        {moneyUsd(row.amountUsd)}
                      </td>
                      <td className="px-3 py-2.5 text-xs">{paymentMethodLabel(row.method)}</td>
                      <td className="px-3 py-2.5 font-mono text-xs">{row.reference ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-xs text-brand-inkMuted">
            Incluye cobros por cierre de estadía en salida y renovaciones de mensualidad registradas en sistema.
          </p>
        </section>
      </div>

      <Modal
        open={createOpen}
        title="Nuevo mensualista"
        onClose={() => {
          setCreateEmailError(null);
          setCreateOpen(false);
        }}
        maxWidthClassName="max-w-3xl"
        footer={
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              onClick={() => {
                setCreateEmailError(null);
                setCreateOpen(false);
              }}
              className="h-10"
            >
              Cancelar
            </Button>
            <Button onClick={() => void submitCreate()} className="h-10 gap-2" disabled={actionLoading}>
              <Save className="h-4 w-4" aria-hidden />
              Guardar
            </Button>
          </div>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-brand-ink">
              Placa
              {requiredMark}
            </label>
            <input
              value={form.plate}
              onChange={(e) => setForm((s) => ({ ...s, plate: normalizePlateInput(e.target.value) }))}
              placeholder="AAA1111"
              maxLength={7}
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              className={inputClassName}
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-brand-ink">
              Tamaño
              {requiredMark}
            </label>
            <Select
              ariaLabel="Tamaño del vehículo"
              options={SIZE_SELECT_OPTIONS}
              value={form.size}
              onChange={(v) => setForm((s) => ({ ...s, size: v as VehicleSize }))}
            />
          </div>

          <div className="space-y-2 sm:col-span-2">
            <label className="block text-sm font-medium text-brand-ink">
              Nombre
              {requiredMark}
            </label>
            <input
              value={form.fullName}
              onChange={(e) => setForm((s) => ({ ...s, fullName: e.target.value }))}
              className={inputClassName}
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-brand-ink">Teléfono</label>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="tel"
              value={form.phone}
              onChange={(e) => setForm((s) => ({ ...s, phone: normalizePhoneDigitsInput(e.target.value) }))}
              placeholder="09xxxxxxxx"
              className={inputClassName}
            />
            <p className="text-xs text-brand-inkMuted">Teléfono o email (uno de los dos es obligatorio).</p>
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-brand-ink">Email</label>
            <input
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => {
                setCreateEmailError(null);
                setForm((s) => ({ ...s, email: e.target.value }));
              }}
              onBlur={(e) => {
                const t = e.target.value.trim();
                setCreateEmailError(t && !isValidOptionalEmail(t) ? "Ingresa un correo electrónico válido." : null);
              }}
              placeholder="ejemplo@correo.com"
              aria-invalid={createEmailError ? true : undefined}
              aria-describedby={createEmailError ? "create-email-error" : undefined}
              className={cn(inputClassName, createEmailError && "border-red-300 focus:border-red-400 focus:ring-red-200/40")}
            />
            {createEmailError ? (
              <p id="create-email-error" className="text-xs text-red-600" role="alert">
                {createEmailError}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-brand-ink">Marca</label>
            <input
              value={form.brand}
              onChange={(e) => setForm((s) => ({ ...s, brand: e.target.value }))}
              className={inputClassName}
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-brand-ink">Modelo</label>
            <input
              value={form.model}
              onChange={(e) => setForm((s) => ({ ...s, model: e.target.value }))}
              className={inputClassName}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <label className="block text-sm font-medium text-brand-ink">Color</label>
            <ComboboxSelect
              ariaLabel="Color del vehículo"
              options={COLOR_COMBO_OPTIONS}
              value={form.color}
              onChange={(v) => setForm((s) => ({ ...s, color: v }))}
              placeholder="Buscar color…"
              emptyMessage="Sin coincidencias"
              menuPlacement="up"
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={editOpen}
        title="Editar mensualista"
        onClose={() => {
          setEditEmailError(null);
          setEditOpen(false);
        }}
        maxWidthClassName="max-w-3xl"
        footer={
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              onClick={() => {
                setEditEmailError(null);
                setEditOpen(false);
              }}
              className="h-10"
            >
              Cancelar
            </Button>
            <Button
              onClick={() => {
                setEditError(null);
                const editPlateNorm = normalizePlateInput(editForm.plate);
                const editEmailTrim = editForm.email.trim();
                if (
                  !editForm.plate.trim() ||
                  !editForm.fullName.trim() ||
                  (!editForm.phone.trim() && !editForm.email.trim())
                ) {
                  setEditError("Completa placa, nombre y al menos teléfono o email.");
                  return;
                }
                if (!isValidMensualistaPlate(editPlateNorm)) {
                  setEditError("La placa debe ser 3 letras y 4 números (ej. AAA1111).");
                  return;
                }
                if (!isValidOptionalEmail(editEmailTrim)) {
                  setEditEmailError("Ingresa un correo electrónico válido.");
                  setEditError("Ingresa un correo electrónico válido.");
                  return;
                }
                void saveMensualista({
                  plate: editPlateNorm,
                  fullName: editForm.fullName.trim(),
                  phone: editForm.phone.trim() || undefined,
                  email: editEmailTrim || undefined,
                  size: editForm.size,
                  brand: editForm.brand.trim() || undefined,
                  model: editForm.model.trim() || undefined,
                  color: editForm.color.trim() || undefined,
                }).then((ok) => {
                  if (ok) setEditOpen(false);
                });
              }}
              className="h-10 gap-2"
              disabled={actionLoading}
            >
              <PencilLine className="h-4 w-4" aria-hidden />
              Guardar cambios
            </Button>
          </div>
        }
      >
        {editError ? (
          <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200/80">
            {editError}
          </p>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-brand-ink">
              Placa
              {requiredMark}
            </label>
            <input
              value={editForm.plate}
              onChange={(e) => setEditForm((s) => ({ ...s, plate: normalizePlateInput(e.target.value) }))}
              placeholder="AAA1111"
              maxLength={7}
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              className={inputClassName}
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-brand-ink">
              Tamaño
              {requiredMark}
            </label>
            <Select
              ariaLabel="Tamaño del vehículo"
              options={SIZE_SELECT_OPTIONS}
              value={editForm.size}
              onChange={(v) => setEditForm((s) => ({ ...s, size: v as VehicleSize }))}
            />
          </div>

          <div className="space-y-2 sm:col-span-2">
            <label className="block text-sm font-medium text-brand-ink">
              Nombre
              {requiredMark}
            </label>
            <input
              value={editForm.fullName}
              onChange={(e) => setEditForm((s) => ({ ...s, fullName: e.target.value }))}
              className={inputClassName}
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-brand-ink">Teléfono</label>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="tel"
              value={editForm.phone}
              onChange={(e) => setEditForm((s) => ({ ...s, phone: normalizePhoneDigitsInput(e.target.value) }))}
              placeholder="09xxxxxxxx"
              className={inputClassName}
            />
            <p className="text-xs text-brand-inkMuted">Teléfono o email (uno de los dos es obligatorio).</p>
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-brand-ink">Email</label>
            <input
              type="email"
              autoComplete="email"
              value={editForm.email}
              onChange={(e) => {
                setEditEmailError(null);
                setEditForm((s) => ({ ...s, email: e.target.value }));
              }}
              onBlur={(e) => {
                const t = e.target.value.trim();
                setEditEmailError(t && !isValidOptionalEmail(t) ? "Ingresa un correo electrónico válido." : null);
              }}
              placeholder="ejemplo@correo.com"
              aria-invalid={editEmailError ? true : undefined}
              aria-describedby={editEmailError ? "edit-email-error" : undefined}
              className={cn(inputClassName, editEmailError && "border-red-300 focus:border-red-400 focus:ring-red-200/40")}
            />
            {editEmailError ? (
              <p id="edit-email-error" className="text-xs text-red-600" role="alert">
                {editEmailError}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-brand-ink">Marca</label>
            <input
              value={editForm.brand}
              onChange={(e) => setEditForm((s) => ({ ...s, brand: e.target.value }))}
              className={inputClassName}
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-brand-ink">Modelo</label>
            <input
              value={editForm.model}
              onChange={(e) => setEditForm((s) => ({ ...s, model: e.target.value }))}
              className={inputClassName}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <label className="block text-sm font-medium text-brand-ink">Color</label>
            <ComboboxSelect
              ariaLabel="Color del vehículo"
              options={COLOR_COMBO_OPTIONS}
              value={editForm.color}
              onChange={(v) => setEditForm((s) => ({ ...s, color: v }))}
              placeholder="Buscar color…"
              emptyMessage="Sin coincidencias"
              menuPlacement="up"
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={renewPayOpen}
        title={renewPayPlate ? `Renovar mensualidad · ${renewPayPlate}` : "Renovar mensualidad"}
        onClose={() => {
          if (!actionLoading) {
            setRenewPayOpen(false);
            setRenewPayReference("");
          }
        }}
        maxWidthClassName="max-w-md"
        footer={
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              className="h-10"
              disabled={actionLoading}
              onClick={() => {
                setRenewPayOpen(false);
                setRenewPayReference("");
              }}
            >
              Cancelar
            </Button>
            <Button
              className="h-10"
              disabled={actionLoading}
              onClick={() => void renew("MONTH", renewPayPlate, renewPayMethod, renewPayReference)}
            >
              {actionLoading ? "Renovando…" : "Confirmar renovación"}
            </Button>
          </div>
        }
      >
        <p className="mb-4 text-sm text-brand-inkMuted">
          Indica cómo se cobró el mes: efectivo o transferencia (con comprobante si aplica).
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setRenewPayMethod("CASH")}
            className={cn(
              "flex h-14 items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-colors",
              renewPayMethod === "CASH"
                ? "border-cian-electrico bg-cian-electrico/10 text-brand-inkStrong ring-1 ring-cian-electrico/30"
                : "border-slate-200 bg-white text-brand-ink hover:border-slate-300",
            )}
          >
            <Banknote className="h-5 w-5" />
            Efectivo
          </button>
          <button
            type="button"
            onClick={() => setRenewPayMethod("TRANSFER")}
            className={cn(
              "flex h-14 items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-colors",
              renewPayMethod === "TRANSFER"
                ? "border-cian-electrico bg-cian-electrico/10 text-brand-inkStrong ring-1 ring-cian-electrico/30"
                : "border-slate-200 bg-white text-brand-ink hover:border-slate-300",
            )}
          >
            <Landmark className="h-5 w-5" />
            Transferencia
          </button>
        </div>
        {renewPayMethod === "TRANSFER" ? (
          <div className="mt-4">
            <label htmlFor="renew-transfer-ref" className="mb-2 block text-sm font-medium text-brand-inkStrong">
              Nº de comprobante
            </label>
            <input
              id="renew-transfer-ref"
              value={renewPayReference}
              onChange={(e) => setRenewPayReference(e.target.value)}
              placeholder="Ej. 00012345"
              className={inputClassName}
            />
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
