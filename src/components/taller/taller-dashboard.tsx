"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import {
  fetchFilterAlternatives,
  listCarModels,
  registerCustomerAndVehicle,
  searchVehicleByPlate,
} from "@/services/taller.actions";

type SearchResult = Awaited<ReturnType<typeof searchVehicleByPlate>>;

type ModelOption = { id: string; label: string };

function idKindLabel(kind: string): string {
  if (kind === "Cedula") return "Cédula";
  if (kind === "Ruc") return "RUC";
  return kind;
}

function fuelTypeLabel(ft: string | null): string {
  if (ft === "Gasoline") return "Gasolina";
  if (ft === "Diesel") return "Diésel";
  return ft ?? "—";
}

export function TallerDashboard({
  washInProgress,
  oilChangeInProgress,
}: {
  washInProgress: number;
  oilChangeInProgress: number;
}) {
  const router = useRouter();
  const [plateInput, setPlateInput] = useState("");
  const [searchResult, setSearchResult] = useState<SearchResult | null>(null);
  const [models, setModels] = useState<ModelOption[]>([]);
  const [showNewFlow, setShowNewFlow] = useState(false);
  const [filters, setFilters] = useState<
    Awaited<ReturnType<typeof fetchFilterAlternatives>> | null
  >(null);
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);

  const [idKind, setIdKind] = useState<"Cedula" | "Ruc">("Cedula");
  const [idNumber, setIdNumber] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [modelMasterId, setModelMasterId] = useState("");
  const [year, setYear] = useState("");
  const [color, setColor] = useState("");
  const [currentMileage, setCurrentMileage] = useState("");
  const [avgDailyKm, setAvgDailyKm] = useState("");
  const [chassisNumber, setChassisNumber] = useState("");
  const [alias, setAlias] = useState("");
  const [lastServiceDate, setLastServiceDate] = useState("");
  const [isTaxi, setIsTaxi] = useState(false);

  const expectedDigits = idKind === "Cedula" ? 10 : 13;

  const loadModels = () => {
    startTransition(async () => {
      const list = await listCarModels();
      setModels(list);
      setModelMasterId((prev) =>
        prev && list.some((m: ModelOption) => m.id === prev) ? prev : (list[0]?.id ?? ""),
      );
    });
  };

  const onSearch = () => {
    setFormError(null);
    setFilters(null);
    startTransition(async () => {
      const res = await searchVehicleByPlate(plateInput);
      setSearchResult(res);
      if (!res.found) {
        setShowNewFlow(true);
        loadModels();
      } else {
        setShowNewFlow(false);
      }
    });
  };

  const onLoadFilters = () => {
    if (!searchResult?.found) return;
    startTransition(async () => {
      const data = await fetchFilterAlternatives(searchResult.vehicle.id);
      setFilters(data);
    });
  };

  const onRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    startTransition(async () => {
      const y = year.trim() ? Number.parseInt(year, 10) : undefined;
      const km = currentMileage.trim() ? Number.parseInt(currentMileage, 10) : undefined;
      const avg = avgDailyKm.trim() ? Number.parseFloat(avgDailyKm) : undefined;
      const result = await registerCustomerAndVehicle({
        idKind,
        idNumber,
        firstName,
        lastName,
        phone,
        email: email || undefined,
        plate: plateInput,
        modelMasterId,
        year: Number.isFinite(y) ? y : undefined,
        color: color || undefined,
        currentMileage: Number.isFinite(km) ? km : undefined,
        avgDailyKm: Number.isFinite(avg) ? avg : undefined,
        chassisNumber: chassisNumber || undefined,
        alias: alias || undefined,
        lastServiceDate: lastServiceDate || undefined,
        isTaxi,
      });
      if (!result.ok) {
        setFormError(result.error);
        return;
      }
      setShowNewFlow(false);
      const res = await searchVehicleByPlate(plateInput);
      setSearchResult(res);
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-10">
      <section className="grid gap-4 sm:grid-cols-2">
        <article className="rounded-xl border border-brand-charcoal bg-brand-charcoal/40 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-brand-cyan">Lavados</p>
          <p className="mt-2 font-display text-4xl text-brand-paper">{washInProgress}</p>
          <p className="mt-1 text-sm text-brand-silver/70">En progreso ahora</p>
        </article>
        <article className="rounded-xl border border-brand-charcoal bg-brand-charcoal/40 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-brand-cyan">
            Cambio de aceite
          </p>
          <p className="mt-2 font-display text-4xl text-brand-paper">{oilChangeInProgress}</p>
          <p className="mt-1 text-sm text-brand-silver/70">En progreso ahora</p>
        </article>
      </section>

      <section className="rounded-xl border border-brand-charcoal bg-brand-charcoal/30 p-6">
        <h2 className="font-display text-lg text-brand-paper">Buscador por placa</h2>
        <p className="mt-1 text-sm text-brand-silver/75">
          Ingresa la placa para localizar el vehículo. Si no existe, se abre el registro de cliente.
        </p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex-1">
            <span className="sr-only">Placa</span>
            <input
              value={plateInput}
              onChange={(e) => setPlateInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && onSearch()}
              placeholder="Ej. ABC1234"
              className="w-full rounded-lg border border-brand-charcoal bg-brand-black px-4 py-3 font-mono text-lg uppercase tracking-widest text-brand-paper placeholder:text-brand-silver/40 focus:border-brand-cyan focus:outline-none focus:ring-1 focus:ring-brand-cyan"
              autoComplete="off"
            />
          </label>
          <button
            type="button"
            onClick={onSearch}
            disabled={pending}
            className="btn-action shrink-0 disabled:opacity-50"
          >
            {pending ? "Buscando…" : "Consultar"}
          </button>
        </div>

        {searchResult?.found && (
          <div className="mt-6 rounded-lg border border-brand-cyan/30 bg-brand-black/60 p-4">
            <p className="text-sm font-medium text-brand-cyan">Vehículo encontrado</p>
            <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-brand-silver/60">Placa</dt>
                <dd className="flex flex-wrap items-center gap-2 font-mono text-brand-paper">
                  {searchResult.vehicle.plate}
                  {searchResult.vehicle.isTaxi && (
                    <span className="rounded bg-amber-500/20 px-2 py-0.5 text-xs font-sans text-amber-300">
                      Taxi / transporte
                    </span>
                  )}
                </dd>
              </div>
              {searchResult.vehicle.alias && (
                <div>
                  <dt className="text-brand-silver/60">Alias</dt>
                  <dd className="text-brand-paper">{searchResult.vehicle.alias}</dd>
                </div>
              )}
              <div>
                <dt className="text-brand-silver/60">Kilometraje</dt>
                <dd className="text-brand-paper">
                  {searchResult.vehicle.currentMileage != null
                    ? `${searchResult.vehicle.currentMileage.toLocaleString("es-EC")} km`
                    : "—"}
                  {searchResult.vehicle.avgDailyKm != null && (
                    <span className="ml-2 text-brand-silver/70">
                      (~{searchResult.vehicle.avgDailyKm.toLocaleString("es-EC", {
                        maximumFractionDigits: 2,
                      })}{" "}
                      km/día)
                    </span>
                  )}
                </dd>
              </div>
              {searchResult.vehicle.chassisNumber && (
                <div className="sm:col-span-2">
                  <dt className="text-brand-silver/60">VIN / chasis</dt>
                  <dd className="break-all font-mono text-sm text-brand-paper">
                    {searchResult.vehicle.chassisNumber}
                  </dd>
                </div>
              )}
              {searchResult.vehicle.lastServiceDate && (
                <div>
                  <dt className="text-brand-silver/60">Última visita</dt>
                  <dd className="text-brand-paper">
                    {new Date(searchResult.vehicle.lastServiceDate).toLocaleDateString("es-EC", {
                      dateStyle: "medium",
                    })}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-brand-silver/60">Cliente</dt>
                <dd className="text-brand-paper">
                  {searchResult.vehicle.customer.firstName} {searchResult.vehicle.customer.lastName}
                </dd>
              </div>
              <div>
                <dt className="text-brand-silver/60">Documento</dt>
                <dd className="font-mono text-brand-paper">
                  {idKindLabel(searchResult.vehicle.customer.idKind)} ·{" "}
                  {searchResult.vehicle.customer.idNumber}
                </dd>
              </div>
              <div>
                <dt className="text-brand-silver/60">Teléfono</dt>
                <dd className="font-mono text-brand-paper">{searchResult.vehicle.customer.phone}</dd>
              </div>
              <div>
                <dt className="text-brand-silver/60">Vehículo</dt>
                <dd className="text-brand-paper">
                  {searchResult.vehicle.modelMaster.brandName}{" "}
                  {searchResult.vehicle.modelMaster.model}
                </dd>
              </div>
              <div>
                <dt className="text-brand-silver/60">Motor / cilindrada</dt>
                <dd className="text-brand-paper">
                  {searchResult.vehicle.modelMaster.engineCode ?? "—"}
                  {searchResult.vehicle.modelMaster.displacementCc != null
                    ? ` · ${searchResult.vehicle.modelMaster.displacementCc} cc`
                    : ""}
                </dd>
              </div>
              <div>
                <dt className="text-brand-silver/60">Combustible / años catálogo</dt>
                <dd className="text-brand-paper">
                  {fuelTypeLabel(searchResult.vehicle.modelMaster.fuelType)}
                  {searchResult.vehicle.modelMaster.yearRangeLabel !== "—"
                    ? ` · ${searchResult.vehicle.modelMaster.yearRangeLabel}`
                    : ""}
                </dd>
              </div>
              <div>
                <dt className="text-brand-silver/60">OEM filtros (aceite / aire / cabina / combustible)</dt>
                <dd className="break-all font-mono text-xs text-brand-silver/90">
                  {searchResult.vehicle.modelMaster.oilFilterOemReference ?? "—"} ·{" "}
                  {searchResult.vehicle.modelMaster.airFilterReference ?? "—"} ·{" "}
                  {searchResult.vehicle.modelMaster.cabinFilterReference ?? "—"} ·{" "}
                  {searchResult.vehicle.modelMaster.fuelFilterReference ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="text-brand-silver/60">Fluidos (10 puntos)</dt>
                <dd className="text-xs text-brand-silver/90">
                  Aceite (visc.): {searchResult.vehicle.modelMaster.viscosityCode} · Refri:{" "}
                  {searchResult.vehicle.modelMaster.coolantType ?? "—"} · Frenos:{" "}
                  {searchResult.vehicle.modelMaster.brakeFluidCode ?? "—"} · Caja:{" "}
                  {searchResult.vehicle.modelMaster.transmissionFluidType ?? "—"} · Diferencial:{" "}
                  {searchResult.vehicle.modelMaster.differentialFluidType ?? "—"}
                </dd>
              </div>
              {(searchResult.vehicle.modelMaster.sparkPlugReference ||
                searchResult.vehicle.modelMaster.batteryGroupSize) && (
                <div>
                  <dt className="text-brand-silver/60">Bujía / batería</dt>
                  <dd className="text-xs text-brand-silver/90">
                    Bujía: {searchResult.vehicle.modelMaster.sparkPlugReference ?? "—"} · Grupo batería:{" "}
                    {searchResult.vehicle.modelMaster.batteryGroupSize ?? "—"}
                  </dd>
                </div>
              )}
              {searchResult.vehicle.modelMaster.technicalNotes && (
                <div className="sm:col-span-2">
                  <dt className="text-brand-silver/60">Notas técnicas (SOP)</dt>
                  <dd className="mt-1 whitespace-pre-wrap text-sm text-brand-paper">
                    {searchResult.vehicle.modelMaster.technicalNotes}
                  </dd>
                </div>
              )}
            </dl>
            <button
              type="button"
              onClick={onLoadFilters}
              disabled={pending}
              className="mt-4 text-sm font-medium text-brand-cyan hover:underline disabled:opacity-50"
            >
              Ver filtros en stock (cruce OEM + IVA 15%)
            </button>
            {filters && (
              <div className="mt-4 border-t border-brand-charcoal pt-4">
                {filters.ok && filters.items.length === 0 && (
                  <p className="text-sm text-brand-silver/70">
                    Sin alternativas con stock. Configura{" "}
                    <code className="text-brand-cyan">oilFilterOemReference</code> en el modelo o
                    productos con el mismo <code className="text-brand-cyan">oemReference</code>.
                  </p>
                )}
                {filters.ok && filters.items.length > 0 && (
                  <ul className="space-y-2">
                    {filters.items.map((item) => (
                      <li
                        key={item.id}
                        className="flex flex-wrap items-baseline justify-between gap-2 rounded-md border border-brand-charcoal/80 px-3 py-2"
                      >
                        <span className="text-brand-paper">
                          {item.brand ? `${item.brand} · ` : ""}
                          {item.name}
                        </span>
                        <span className="font-mono text-brand-cyan">
                          ${item.priceWithTaxIncluded.toFixed(2)}{" "}
                          <span className="text-xs text-brand-silver/60">IVA incl.</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {!filters.ok && (
                  <p className="text-sm text-red-400">{filters.reason}</p>
                )}
              </div>
            )}
          </div>
        )}

        {showNewFlow && searchResult && !searchResult.found && (
          <div className="mt-6 rounded-lg border border-amber-500/40 bg-amber-500/5 p-4">
            <p className="text-sm font-medium text-amber-200">Nuevo cliente / vehículo</p>
            <p className="mt-1 text-sm text-brand-silver/80">
              Placa <span className="font-mono text-brand-paper">{searchResult.plate}</span> no registrada.
              Completa los datos para dar de alta.
            </p>
            <form onSubmit={onRegister} className="mt-4 grid gap-3 sm:grid-cols-2">
              <label>
                <span className="text-xs text-brand-silver/60">Tipo de documento</span>
                <select
                  value={idKind}
                  onChange={(e) => setIdKind(e.target.value as "Cedula" | "Ruc")}
                  className="mt-1 w-full rounded-lg border border-brand-charcoal bg-brand-black px-3 py-2 text-brand-paper focus:border-brand-cyan focus:outline-none"
                >
                  <option value="Cedula">Cédula (10 dígitos)</option>
                  <option value="Ruc">RUC (13 dígitos)</option>
                </select>
              </label>
              <label>
                <span className="text-xs text-brand-silver/60">Número (solo dígitos)</span>
                <input
                  required
                  value={idNumber}
                  onChange={(e) => setIdNumber(e.target.value)}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder={`${expectedDigits} dígitos`}
                  className="mt-1 w-full rounded-lg border border-brand-charcoal bg-brand-black px-3 py-2 font-mono text-brand-paper focus:border-brand-cyan focus:outline-none"
                />
              </label>
              <label>
                <span className="text-xs text-brand-silver/60">Teléfono</span>
                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-brand-charcoal bg-brand-black px-3 py-2 text-brand-paper focus:border-brand-cyan focus:outline-none"
                />
              </label>
              <label>
                <span className="text-xs text-brand-silver/60">Nombres</span>
                <input
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-brand-charcoal bg-brand-black px-3 py-2 text-brand-paper focus:border-brand-cyan focus:outline-none"
                />
              </label>
              <label>
                <span className="text-xs text-brand-silver/60">Apellidos</span>
                <input
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-brand-charcoal bg-brand-black px-3 py-2 text-brand-paper focus:border-brand-cyan focus:outline-none"
                />
              </label>
              <label className="sm:col-span-2">
                <span className="text-xs text-brand-silver/60">Correo (opcional)</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-brand-charcoal bg-brand-black px-3 py-2 text-brand-paper focus:border-brand-cyan focus:outline-none"
                />
              </label>
              <label className="sm:col-span-2">
                <span className="text-xs text-brand-silver/60">Modelo del catálogo</span>
                <select
                  required
                  value={modelMasterId}
                  onChange={(e) => setModelMasterId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-brand-charcoal bg-brand-black px-3 py-2 text-brand-paper focus:border-brand-cyan focus:outline-none"
                >
                  {models.length === 0 ? (
                    <option value="">Cargando modelos…</option>
                  ) : (
                    models.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))
                  )}
                </select>
              </label>
              <label>
                <span className="text-xs text-brand-silver/60">Año (opcional)</span>
                <input
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  inputMode="numeric"
                  className="mt-1 w-full rounded-lg border border-brand-charcoal bg-brand-black px-3 py-2 text-brand-paper focus:border-brand-cyan focus:outline-none"
                />
              </label>
              <label>
                <span className="text-xs text-brand-silver/60">Color (opcional)</span>
                <input
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-brand-charcoal bg-brand-black px-3 py-2 text-brand-paper focus:border-brand-cyan focus:outline-none"
                />
              </label>
              <label>
                <span className="text-xs text-brand-silver/60">Km odómetro (opcional)</span>
                <input
                  value={currentMileage}
                  onChange={(e) => setCurrentMileage(e.target.value)}
                  inputMode="numeric"
                  placeholder="78500"
                  className="mt-1 w-full rounded-lg border border-brand-charcoal bg-brand-black px-3 py-2 text-brand-paper focus:border-brand-cyan focus:outline-none"
                />
              </label>
              <label>
                <span className="text-xs text-brand-silver/60">Km/día promedio (opcional)</span>
                <input
                  value={avgDailyKm}
                  onChange={(e) => setAvgDailyKm(e.target.value)}
                  inputMode="decimal"
                  placeholder="42.5"
                  className="mt-1 w-full rounded-lg border border-brand-charcoal bg-brand-black px-3 py-2 text-brand-paper focus:border-brand-cyan focus:outline-none"
                />
              </label>
              <label>
                <span className="text-xs text-brand-silver/60">VIN / chasis (opcional)</span>
                <input
                  value={chassisNumber}
                  onChange={(e) => setChassisNumber(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-brand-charcoal bg-brand-black px-3 py-2 font-mono text-sm text-brand-paper focus:border-brand-cyan focus:outline-none"
                />
              </label>
              <label className="sm:col-span-2">
                <span className="text-xs text-brand-silver/60">Alias del vehículo (opcional)</span>
                <input
                  value={alias}
                  onChange={(e) => setAlias(e.target.value)}
                  placeholder="Ej. El Consentido"
                  className="mt-1 w-full rounded-lg border border-brand-charcoal bg-brand-black px-3 py-2 text-brand-paper focus:border-brand-cyan focus:outline-none"
                />
              </label>
              <label>
                <span className="text-xs text-brand-silver/60">Última visita (opcional)</span>
                <input
                  type="date"
                  value={lastServiceDate}
                  onChange={(e) => setLastServiceDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-brand-charcoal bg-brand-black px-3 py-2 text-brand-paper focus:border-brand-cyan focus:outline-none"
                />
              </label>
              <label className="flex items-center gap-2 sm:col-span-2">
                <input
                  type="checkbox"
                  checked={isTaxi}
                  onChange={(e) => setIsTaxi(e.target.checked)}
                  className="size-4 accent-brand-cyan"
                />
                <span className="text-sm text-brand-silver/80">
                  Taxi o transporte público (alertas de mantenimiento más frecuentes)
                </span>
              </label>
              {formError && (
                <p className="sm:col-span-2 text-sm text-red-400">{formError}</p>
              )}
              <div className="sm:col-span-2 flex gap-3">
                <button
                  type="submit"
                  disabled={pending || models.length === 0}
                  className="btn-action disabled:opacity-50"
                >
                  Guardar registro
                </button>
                <button
                  type="button"
                  onClick={() => setShowNewFlow(false)}
                  className="rounded-lg border border-brand-charcoal px-4 py-2 text-sm text-brand-silver hover:bg-brand-charcoal/50"
                >
                  Cerrar
                </button>
              </div>
            </form>
          </div>
        )}
      </section>

      <section className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg text-brand-paper">Checklist de seguridad</h2>
          <p className="text-sm text-brand-silver/75">10 puntos antes de operar en el vehículo.</p>
        </div>
        <Link
          href="/taller/checklist-10"
          className="inline-flex items-center justify-center rounded-lg bg-brand-cyan px-6 py-3 text-base font-bold text-brand-ink shadow-[0_0_24px_rgba(0,229,255,0.35)] transition hover:opacity-90"
        >
          Iniciar 10 puntos
        </Link>
      </section>
    </div>
  );
}
