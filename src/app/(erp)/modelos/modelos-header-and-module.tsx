"use client";

import { Layers } from "lucide-react";

import { ModelosTable } from "./modelos-table";

export function ModelosHeaderAndModule() {
  return (
    <div className="space-y-6">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-50 ring-1 ring-slate-200/80 shadow-sm">
            <Layers className="h-6 w-6 text-primary" strokeWidth={1.75} />
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl">
              Catálogo de modelos
            </h1>
            <p className="mt-2 max-w-2xl text-slate-500">
              Maestro técnico de modelos: marca, rango de años, viscosidad y referencias de filtros.
            </p>
          </div>
        </div>
      </div>

      <ModelosTable />
    </div>
  );
}

