"use client";

import { BadgeCheck, CarFront, QrCode, RotateCcw, UserRound } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type SizeMode = "SMALL" | "MEDIUM" | "LARGE";

type CheckinJson = {
  ok: boolean;
  error?: string;
  reused?: boolean;
  stay?: {
    id: string;
    ticketId: string | null;
    ticketQrToken: string | null;
    enteredAt: string;
    status: string;
    entryObservation?: string | null;
  };
  vehicle?: { id: number; plate: string; size: string };
  subscription?: { active: boolean; id?: number; endsAt?: string };
};

type RecepcionPreviewJson = {
  ok: boolean;
  plate?: string;
  openStay: { id: string; enteredAt: string } | null;
  mensualidad: {
    registradoComoCliente: boolean;
    nombreCliente: string | null;
    telefono: string | null;
    email: string | null;
    suscripcionActiva: {
      id: number;
      vigenciaDesde: string;
      vigenciaHasta: string;
    } | null;
  } | null;
};

const SIZE_OPTIONS: { mode: SizeMode; label: string; api: string | null }[] = [
  { mode: "SMALL", label: "Pequeño", api: "SMALL" },
  { mode: "MEDIUM", label: "Mediano", api: "MEDIUM" },
  { mode: "LARGE", label: "Grande", api: "LARGE" },
];

function isValidPlate(input: string): boolean {
  const normalized = input.trim().toUpperCase().replace(/-/g, "");
  return /^[A-Z]{3}\d{4}$/.test(normalized);
}

function sanitizePlateInput(raw: string): string {
  const ascii = raw
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const chars = ascii.replace(/[^A-Z0-9]/g, "").split("");

  let out = "";
  for (const ch of chars) {
    if (out.length < 3) {
      if (/[A-Z]/.test(ch)) out += ch;
      continue;
    }
    if (out.length < 7) {
      if (/\d/.test(ch)) out += ch;
      if (out.length === 7) break;
    }
  }
  return out;
}

function formatDateTime(value: string): string {
  return new Date(value).toLocaleString("es-EC", { dateStyle: "short", timeStyle: "short" });
}

function toDatetimeLocalValue(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("es-EC", { day: "numeric", month: "short", year: "numeric" });
}

export function GarajeRecepcionView() {
  const plateRef = useRef<HTMLInputElement>(null);
  const prevValidPlateRef = useRef<string>("");
  const [plate, setPlate] = useState("");
  const [sizeMode, setSizeMode] = useState<SizeMode>("MEDIUM");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CheckinJson | null>(null);
  const [entryObservation, setEntryObservation] = useState("");
  const [enteredAtLocal, setEnteredAtLocal] = useState("");
  const [preview, setPreview] = useState<RecepcionPreviewJson | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  useEffect(() => {
    setEnteredAtLocal(toDatetimeLocalValue(new Date()));
  }, []);

  // Al cambiar de placa válida, hora nueva (evita arrastrar la hora de otra placa).
  useEffect(() => {
    const p = plate.trim();
    if (!isValidPlate(p)) return;
    if (prevValidPlateRef.current && prevValidPlateRef.current !== p) {
      setEnteredAtLocal(toDatetimeLocalValue(new Date()));
    }
    prevValidPlateRef.current = p;
  }, [plate]);

  // Vista previa: mensualidad y estadía abierta (sin consultar checkout / tarifas).
  useEffect(() => {
    if (!isValidPlate(plate)) {
      setPreview(null);
      return;
    }
    const ac = new AbortController();
    const t = window.setTimeout(() => {
      void (async () => {
        setPreviewLoading(true);
        try {
          const res = await fetch(
            `/api/garaje/recepcion/preview?plate=${encodeURIComponent(plate.trim())}`,
            { signal: ac.signal },
          );
          if (ac.signal.aborted) return;
          if (!res.ok) {
            setPreview(null);
            return;
          }
          const data = (await res.json()) as RecepcionPreviewJson;
          if (ac.signal.aborted) return;
          if (data.ok) {
            setPreview(data);
            if (data.openStay?.enteredAt) {
              setEnteredAtLocal(toDatetimeLocalValue(new Date(data.openStay.enteredAt)));
            }
          }
        } catch {
          if (!ac.signal.aborted) setPreview(null);
        } finally {
          setPreviewLoading(false);
        }
      })();
    }, 400);
    return () => {
      window.clearTimeout(t);
      ac.abort();
    };
  }, [plate]);

  useEffect(() => {
    const focusTimeoutId = window.setTimeout(() => {
      plateRef.current?.focus();
    }, 0);
    return () => {
      window.clearTimeout(focusTimeoutId);
    };
  }, []);

  const submit = useCallback(async () => {
    setError(null);
    const p = plate.trim();
    if (!p) {
      setError("Ingresa la placa.");
      window.setTimeout(() => plateRef.current?.focus(), 0);
      return;
    }
    if (!isValidPlate(p)) {
      setError("Formato de placa inválido. Usa 3 letras y 4 números (ej. AAA1111 o AAA-1111).");
      window.setTimeout(() => plateRef.current?.focus(), 0);
      return;
    }
    if (!enteredAtLocal.trim()) {
      setError("Indica la hora de entrada.");
      return;
    }
    const enteredAtMs = new Date(enteredAtLocal).getTime();
    if (Number.isNaN(enteredAtMs)) {
      setError("Hora de entrada inválida.");
      return;
    }

    const opt = SIZE_OPTIONS.find((o) => o.mode === sizeMode);
    const vehicleSize = opt?.api;

    setLoading(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch("/api/garaje/checkin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          plate: p,
          vehicleSize,
          enteredAt: new Date(enteredAtLocal).toISOString(),
          ...(entryObservation.trim() ? { entryObservation: entryObservation.trim() } : {}),
        }),
      });
      let data: CheckinJson | null = null;
      try {
        data = (await res.json()) as CheckinJson;
      } catch {
        data = null;
      }
      if (controller.signal.aborted) return;
      if (!res.ok) {
        setError(data?.error ?? `Error del servidor (${res.status}).`);
        return;
      }
      if (!data || !data.ok) {
        setError(data?.error ?? "Error al registrar entrada.");
        return;
      }
      setResult(data);
    } catch (e) {
      if (controller.signal.aborted) return;
      if (e instanceof DOMException && e.name === "AbortError") {
        setError("La recepción tardó demasiado en responder. Intenta nuevamente.");
      } else {
        setError("No se pudo conectar con el servidor. Intenta nuevamente.");
      }
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  }, [enteredAtLocal, entryObservation, plate, sizeMode]);

  const reset = useCallback(() => {
    setResult(null);
    setError(null);
    setPlate("");
    setSizeMode("MEDIUM");
    setEntryObservation("");
    setEnteredAtLocal(toDatetimeLocalValue(new Date()));
    setPreview(null);
    prevValidPlateRef.current = "";
    window.setTimeout(() => plateRef.current?.focus(), 0);
  }, []);

  const token = result?.stay?.ticketQrToken;
  const qrSrc =
    token != null
      ? `https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${encodeURIComponent(token)}`
      : null;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">
        <Link
          href="/garaje"
          className="inline-flex items-center gap-1 text-sm font-medium text-brand-inkMuted transition-colors hover:text-brand-inkStrong"
        >
          ← Panel de garaje
        </Link>
      </div>

      <div className="space-y-6">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-50 ring-1 ring-slate-200/80 shadow-sm">
              <QrCode className="h-6 w-6 text-primary" strokeWidth={1.75} aria-hidden />
            </span>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl">
                Recepción garaje
              </h1>
              <p className="mt-2 max-w-2xl text-slate-500">
                Primero validamos mensualidad y estadía; luego registras la entrada. El QR es auxiliar para salida.
              </p>
            </div>
          </div>
        </div>

      {!result ? (
        <div className="space-y-6">
          {isValidPlate(plate) && preview?.mensualidad?.registradoComoCliente ? (
            <div
              className={cn(
                "rounded-2xl border p-5 shadow-sm ring-1",
                preview.mensualidad.suscripcionActiva
                  ? "border-emerald-200/90 bg-gradient-to-br from-emerald-50/90 to-white ring-emerald-200/70"
                  : "border-amber-200/90 bg-amber-50/50 ring-amber-200/60",
              )}
            >
              <div className="flex flex-wrap items-start gap-3">
                <span
                  className={cn(
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1",
                    preview.mensualidad.suscripcionActiva
                      ? "bg-emerald-100 text-emerald-800 ring-emerald-200/80"
                      : "bg-amber-100 text-amber-800 ring-amber-200/80",
                  )}
                >
                  <UserRound className="h-5 w-5" strokeWidth={1.75} aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-brand-inkMuted">
                    Mensualidad (registro de cliente)
                  </p>
                  <p className="mt-1 text-lg font-semibold text-brand-inkStrong">
                    {preview.mensualidad.nombreCliente}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-brand-inkMuted">
                    {preview.mensualidad.telefono ? (
                      <span>Tel. {preview.mensualidad.telefono}</span>
                    ) : null}
                    {preview.mensualidad.email ? <span>{preview.mensualidad.email}</span> : null}
                  </div>
                  {preview.mensualidad.suscripcionActiva ? (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-900 ring-1 ring-emerald-200/80">
                        <BadgeCheck className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
                        Vigente hasta {formatShortDate(preview.mensualidad.suscripcionActiva.vigenciaHasta)}
                      </span>
                      <span className="text-xs text-brand-inkSubtle">
                        En salida no aplica cobro por estadía mientras siga vigente.
                      </span>
                    </div>
                  ) : (
                    <p className="mt-3 text-sm font-medium text-amber-900">
                      Sin suscripción activa en este momento: en salida se aplicará tarifa de visitante si corresponde.
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : null}

          {isValidPlate(plate) &&
          preview?.mensualidad &&
          !preview.mensualidad.registradoComoCliente &&
          preview.mensualidad.suscripcionActiva ? (
            <div className="rounded-2xl border border-blue-200/90 bg-blue-50/60 p-5 shadow-sm ring-1 ring-blue-200/60">
              <div className="flex items-start gap-3">
                <CarFront className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" strokeWidth={1.75} aria-hidden />
                <div>
                  <p className="text-sm font-semibold text-blue-950">Suscripción activa (sin ficha de cliente)</p>
                  <p className="mt-1 text-xs text-blue-900/90">
                    Vigente hasta {formatShortDate(preview.mensualidad.suscripcionActiva.vigenciaHasta)}. Salida sin
                    cobro por estadía si la suscripción sigue vigente.
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          {isValidPlate(plate) && preview?.openStay ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm text-brand-inkStrong ring-1 ring-slate-200/70">
              <span className="font-semibold">Ya en patio:</span> hay una estadía abierta para esta placa. La hora de
              entrada se precargó; puedes corregirla y volver a registrar para actualizar.
            </div>
          ) : null}

          {isValidPlate(plate) && previewLoading ? (
            <p className="text-xs text-brand-inkMuted">Consultando mensualidad y estadía…</p>
          ) : null}

          <div>
            <label htmlFor="plate" className="mb-2 block text-sm font-medium text-brand-inkStrong">
              Placa
            </label>
            <input
              ref={plateRef}
              id="plate"
              type="text"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="Ej. ABC-1234"
              value={plate}
              onChange={(e) => setPlate(sanitizePlateInput(e.target.value))}
              onKeyDown={(e) => {
                if (e.key === "Enter") void submit();
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-lg font-semibold tracking-wider text-brand-inkStrong shadow-sm outline-none ring-0 transition-[box-shadow,border-color] placeholder:font-normal placeholder:tracking-normal placeholder:text-brand-inkFaint focus:border-cian-electrico focus:ring-2 focus:ring-cian-electrico/25"
            />
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-brand-inkStrong">Tamaño del vehículo</p>
            <p className="mb-3 text-xs text-brand-inkMuted">Selecciona el tamaño para aplicar la tarifa.</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {SIZE_OPTIONS.map((o) => (
                <button
                  key={o.mode}
                  type="button"
                  onClick={() => setSizeMode(o.mode)}
                  className={cn(
                    "rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors",
                    sizeMode === o.mode
                      ? "border-cian-electrico bg-cian-electrico/10 text-brand-inkStrong ring-1 ring-cian-electrico/30"
                      : "border-slate-200 bg-white text-brand-ink hover:border-slate-300",
                  )}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="entered-at" className="mb-2 block text-sm font-medium text-brand-inkStrong">
              Hora de entrada
            </label>
            <input
              id="entered-at"
              type="datetime-local"
              step={60}
              value={enteredAtLocal}
              onChange={(e) => setEnteredAtLocal(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-brand-inkStrong shadow-sm outline-none transition-[box-shadow,border-color] focus:border-cian-electrico focus:ring-2 focus:ring-cian-electrico/25"
            />
            <p className="mt-1 text-xs text-brand-inkSubtle">
              Puedes ajustarla para correcciones o ingreso diferido. Si la placa ya tiene ticket abierto, se actualiza
              esta hora.
            </p>
          </div>

          <div>
            <label
              htmlFor="entry-observation"
              className="mb-2 block text-sm font-medium text-brand-inkStrong"
            >
              Observaciones de ingreso
            </label>
            <textarea
              id="entry-observation"
              rows={3}
              maxLength={500}
              value={entryObservation}
              onChange={(e) => setEntryObservation(e.target.value)}
              placeholder='Ej. "Rayón en puerta derecha", "Sin espejo izquierdo"'
              className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-brand-inkStrong shadow-sm outline-none transition-[box-shadow,border-color] placeholder:text-brand-inkFaint focus:border-cian-electrico focus:ring-2 focus:ring-cian-electrico/25"
            />
            <p className="mt-1 text-xs text-brand-inkSubtle">
              Opcional. Se guarda para respaldo operativo y prevención de reclamos.
            </p>
          </div>

          {error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200/80">
              {error}
            </p>
          ) : null}

          <Button
            type="button"
            className="h-12 w-full text-base font-semibold"
            disabled={loading}
            onClick={() => void submit()}
          >
            {loading
              ? "Registrando…"
              : preview?.mensualidad?.suscripcionActiva
                ? "Registrar entrada (mensualidad vigente)"
                : "Registrar entrada y generar QR"}
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {result.reused && !result.subscription?.active ? (
            <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200/80">
              Ticket existente.
            </p>
          ) : null}

          <div className="rounded-2xl border border-slate-200/90 bg-slate-50/80 p-6 shadow-sm ring-1 ring-slate-200/60">
            {!result.reused ? (
              <p className="text-center text-xs font-medium uppercase tracking-wide text-brand-inkMuted">
                Entrada registrada
              </p>
            ) : null}
            <p
              className={cn(
                "text-center text-3xl font-bold tabular-nums tracking-wider text-brand-inkStrong",
                !result.reused ? "mt-2" : "",
              )}
            >
              {result.vehicle?.plate ?? plate.trim()}
            </p>
            {result.subscription?.active ? (
              <div className="mx-auto mt-4 max-w-md rounded-xl border border-emerald-200/90 bg-emerald-50/90 px-4 py-3 text-left ring-1 ring-emerald-200/70">
                <p className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
                  <BadgeCheck className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden />
                  Mensualidad vigente
                </p>
                <p className="mt-1 text-xs text-emerald-900/90">
                  No se cobra por estadía al salir mientras la suscripción siga activa. Puedes identificar el vehículo
                  por placa en salida; el QR es respaldo.
                </p>
                {result.subscription.endsAt ? (
                  <p className="mt-2 text-xs font-medium text-emerald-800">
                    Vigencia hasta {formatShortDate(result.subscription.endsAt)}
                  </p>
                ) : null}
              </div>
            ) : null}
            <p className="mt-2 text-center text-sm text-brand-inkMuted">
              Tamaño:{" "}
              <span className="font-medium text-brand-inkStrong">
                {result.vehicle?.size === "SMALL"
                  ? "Pequeño"
                  : result.vehicle?.size === "LARGE"
                    ? "Grande"
                    : "Mediano"}
              </span>
            </p>
            <p className="mt-1 text-center text-sm text-brand-inkMuted">
              Entrada:{" "}
              <span className="font-medium text-brand-inkStrong">
                {result.stay?.enteredAt ? formatDateTime(result.stay.enteredAt) : "—"}
              </span>
            </p>
            {result.stay?.entryObservation ? (
              <p className="mt-3 rounded-lg bg-white px-3 py-2 text-left text-xs text-brand-ink ring-1 ring-slate-200/80">
                <span className="font-semibold text-brand-inkStrong">Observación de ingreso: </span>
                {result.stay.entryObservation}
              </p>
            ) : null}
          </div>

          {qrSrc && token ? (
            <div className="flex flex-col items-center gap-4">
              {result.subscription?.active ? (
                <p className="max-w-md text-center text-xs font-medium text-brand-inkMuted">
                  Código auxiliar (opcional si ya usas mensualidad + placa en salida)
                </p>
              ) : null}
              <div className="relative h-[280px] w-[280px] overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
                {/* <img> evita estados raros de next/image al volver con el router del cliente */}
                <img
                  src={qrSrc}
                  alt="Código QR de salida"
                  width={264}
                  height={264}
                  className="block h-[264px] w-[264px]"
                  decoding="async"
                />
              </div>
              <p className="max-w-md text-center text-xs text-brand-inkMuted">
                Ticket:{" "}
                <span className="font-mono font-medium text-brand-inkStrong">
                  {result.stay?.ticketId}
                </span>
                <br />
                Escanea en salida o indica la placa en cobro.
              </p>
            </div>
          ) : null}

          <Button type="button" variant="secondary" className="w-full gap-2" onClick={reset}>
            <RotateCcw className="h-4 w-4" aria-hidden />
            Nueva entrada
          </Button>
        </div>
      )}
      </div>
    </div>
  );
}
