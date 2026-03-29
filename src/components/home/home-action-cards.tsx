"use client";

import Link from "next/link";

import { Car, ChevronRight, LayoutDashboard, Package, Users } from "lucide-react";

const linkClass =
  "group flex aspect-square w-[190px] flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow-md active:scale-[0.99] sm:w-[220px] sm:p-6";

const iconWrapClass =
  "flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-primary ring-1 ring-slate-200/80 transition group-hover:bg-primary/5 group-hover:ring-primary/20 sm:h-16 sm:w-16";

export function HomeActionCards() {
  return (
    <nav
      className="mt-3 w-full"
      aria-label="Accesos principales"
    >
      <div className="flex gap-4 overflow-x-auto pb-2 pr-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <Link href="/garaje" className={linkClass}>
          <span className={iconWrapClass}>
            <Car className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={1.75} aria-hidden />
          </span>
          <span className="text-center leading-tight">
            <span className="block text-base font-semibold tracking-tight text-brand-inkStrong sm:text-lg">
              Garaje
            </span>
            <span className="mt-1 block text-sm font-medium text-brand-inkMuted sm:text-base">
              Recepción y QR
            </span>
          </span>
          <ChevronRight
            className="h-5 w-5 text-brand-inkFaint transition group-hover:translate-x-0.5 group-hover:text-brand-inkMuted"
            strokeWidth={1.75}
            aria-hidden
          />
        </Link>

        <Link href="/dashboard" className={linkClass}>
          <span className={iconWrapClass}>
            <LayoutDashboard className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={1.75} aria-hidden />
          </span>
          <span className="text-center leading-tight">
            <span className="block text-base font-semibold tracking-tight text-brand-inkStrong sm:text-lg">
              Dashboard
            </span>
            <span className="mt-1 block text-sm font-medium text-brand-inkMuted sm:text-base">
              Resumen del ERP
            </span>
          </span>
          <ChevronRight
            className="h-5 w-5 text-brand-inkFaint transition group-hover:translate-x-0.5 group-hover:text-brand-inkMuted"
            strokeWidth={1.75}
            aria-hidden
          />
        </Link>

        <Link href="/inventario" className={linkClass}>
          <span className={iconWrapClass}>
            <Package className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={1.75} aria-hidden />
          </span>
          <span className="text-center leading-tight">
            <span className="block text-base font-semibold tracking-tight text-brand-inkStrong sm:text-lg">
              Productos
            </span>
            <span className="mt-1 block text-sm font-medium text-brand-inkMuted sm:text-base">
              Inventario
            </span>
          </span>
          <ChevronRight
            className="h-5 w-5 text-brand-inkFaint transition group-hover:translate-x-0.5 group-hover:text-brand-inkMuted"
            strokeWidth={1.75}
            aria-hidden
          />
        </Link>

        <Link href="/clientes" className={linkClass}>
          <span className={iconWrapClass}>
            <Users className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={1.75} aria-hidden />
          </span>
          <span className="text-center leading-tight">
            <span className="block text-base font-semibold tracking-tight text-brand-inkStrong sm:text-lg">
              Clientes
            </span>
            <span className="mt-1 block text-sm font-medium text-brand-inkMuted sm:text-base">
              Base y vehículos
            </span>
          </span>
          <ChevronRight
            className="h-5 w-5 text-brand-inkFaint transition group-hover:translate-x-0.5 group-hover:text-brand-inkMuted"
            strokeWidth={1.75}
            aria-hidden
          />
        </Link>
      </div>
    </nav>
  );
}
