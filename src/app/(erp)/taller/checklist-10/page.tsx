"use client";

import Link from "next/link";
import { useState } from "react";

const POINTS = [
  "Frenos y estado del pedal",
  "Luces (altas, bajas, direccionales)",
  "Nivel y estado de llantas (incl. refacción)",
  "Extintor y botiquín",
  "Cinturones de seguridad",
  "Espejos retrovisores",
  "Fugas visibles (aceite, refrigerante, frenos)",
  "Bocina y limpiaparabrisas",
  "Documentación y placa legible",
  "Área de trabajo despejada y EPP del operario",
] as const;

export default function Checklist10Page() {
  const [done, setDone] = useState<Record<number, boolean>>({});

  const toggle = (i: number) => {
    setDone((prev) => ({ ...prev, [i]: !prev[i] }));
  };

  const completed = POINTS.reduce((n, _, i) => n + (done[i] ? 1 : 0), 0);

  return (
    <div className="mx-auto max-w-2xl px-6 py-10 md:px-10 md:py-14">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight text-brand-inkStrong">
          Checklist · 10 puntos
        </h1>
        <Link
          href="/taller"
          className="text-sm font-medium text-primary hover:underline"
        >
          ← Recepción
        </Link>
      </div>

      <p className="text-sm text-brand-inkMuted">
        Marca cada ítem antes de autorizar trabajo. Progreso:{" "}
        <span className="font-mono font-semibold text-brand-inkStrong">
          {completed}/{POINTS.length}
        </span>
      </p>

      <ol className="mt-8 space-y-3">
        {POINTS.map((label, i) => (
          <li key={label}>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200/90 bg-slate-50/50 px-4 py-4 transition-colors hover:border-slate-300 hover:bg-white">
              <input
                type="checkbox"
                checked={!!done[i]}
                onChange={() => toggle(i)}
                className="mt-1 size-4 accent-[#00F2FF]"
              />
              <span className="text-brand-inkStrong">
                <span className="font-mono text-sm text-primary">{i + 1}. </span>
                {label}
              </span>
            </label>
          </li>
        ))}
      </ol>
    </div>
  );
}
