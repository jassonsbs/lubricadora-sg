"use client";

import Link from "next/link";

import { ChevronRight, LayoutDashboard, Package, Users } from "lucide-react";

const linkClass =
  "group flex items-center gap-4 rounded-2xl border border-slate-200/90 bg-white px-5 py-5 shadow-sm transition hover:border-slate-300 hover:shadow-md active:scale-[0.99] sm:px-6 sm:py-6";

const iconWrapClass =
  "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-primary ring-1 ring-slate-200/80 transition group-hover:bg-primary/5 group-hover:ring-primary/20";

export function HomeActionCards() {
  return (
    <nav className="mx-auto mt-14 w-full max-w-md space-y-3" aria-label="Accesos principales">
      <Link href="/dashboard" className={linkClass}>
        <span className={iconWrapClass}>
          <LayoutDashboard className="h-5 w-5" strokeWidth={1.75} aria-hidden />
        </span>
        <span className="min-w-0 flex-1 text-left">
          <span className="block text-base font-semibold tracking-tight text-brand-inkStrong">
            Dashboard
          </span>
          <span className="mt-0.5 block text-sm text-brand-inkMuted">Resumen e inicio del ERP</span>
        </span>
        <ChevronRight
          className="h-5 w-5 shrink-0 text-brand-inkFaint transition group-hover:translate-x-0.5 group-hover:text-brand-inkMuted"
          strokeWidth={1.75}
          aria-hidden
        />
      </Link>

      <Link href="/inventario" className={linkClass}>
        <span className={iconWrapClass}>
          <Package className="h-5 w-5" strokeWidth={1.75} aria-hidden />
        </span>
        <span className="min-w-0 flex-1 text-left">
          <span className="block text-base font-semibold tracking-tight text-brand-inkStrong">
            Productos
          </span>
          <span className="mt-0.5 block text-sm text-brand-inkMuted">Inventario y catálogo</span>
        </span>
        <ChevronRight
          className="h-5 w-5 shrink-0 text-brand-inkFaint transition group-hover:translate-x-0.5 group-hover:text-brand-inkMuted"
          strokeWidth={1.75}
          aria-hidden
        />
      </Link>

      <Link href="/clientes" className={linkClass}>
        <span className={iconWrapClass}>
          <Users className="h-5 w-5" strokeWidth={1.75} aria-hidden />
        </span>
        <span className="min-w-0 flex-1 text-left">
          <span className="block text-base font-semibold tracking-tight text-brand-inkStrong">
            Clientes
          </span>
          <span className="mt-0.5 block text-sm text-brand-inkMuted">Base y vehículos</span>
        </span>
        <ChevronRight
          className="h-5 w-5 shrink-0 text-brand-inkFaint transition group-hover:translate-x-0.5 group-hover:text-brand-inkMuted"
          strokeWidth={1.75}
          aria-hidden
        />
      </Link>
    </nav>
  );
}
