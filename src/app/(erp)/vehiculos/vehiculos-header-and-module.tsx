"use client";

import { Car } from "lucide-react";

import { VehiculosTable } from "./vehiculos-table";

export function VehiculosHeaderAndModule() {
  return (
    <div className="space-y-6">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-50 ring-1 ring-slate-200/80 shadow-sm">
            <Car className="h-6 w-6 text-primary" strokeWidth={1.75} />
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl">Vehículos</h1>
            <p className="mt-2 max-w-2xl text-slate-500">
              Flota registrada: placa, propietario, modelo y datos operativos. Búsqueda global y exportación CSV.
            </p>
          </div>
        </div>
      </div>
      <VehiculosTable />
    </div>
  );
}
