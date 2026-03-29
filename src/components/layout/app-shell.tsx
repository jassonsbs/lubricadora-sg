"use client";

import {
  Bell,
  CircleDollarSign,
  CalendarClock,
  ChevronRight,
  ClipboardList,
  Droplets,
  QrCode,
  LayoutDashboard,
  Menu,
  Car,
  Layers,
  Package,
  Settings,
  Users,
  UserRound,
  BarChart3,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { TURNOS_MODULE_PAUSED } from "@/config/feature-flags";

const SIDEBAR_W = "w-[260px]";
const SIDEBAR_MARGIN = "md:ml-[260px]";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  paused: boolean;
  badgeText?: string;
};

const erpNavItems: NavItem[] = [
  { href: "/dashboard", label: "Inicio", icon: LayoutDashboard, paused: false },
  { href: "/clientes", label: "Clientes", icon: Users, paused: false, badgeText: "Nuevo" },
  { href: "/inventario", label: "Inventario", icon: Package, paused: false, badgeText: "Nuevo" },
  { href: "/vehiculos", label: "Vehículos", icon: Car, paused: false },
  { href: "/modelos", label: "Catálogo de modelos", icon: Layers, paused: false },
  { href: "/turnos", label: "Gestión de pozos", icon: CalendarClock, paused: TURNOS_MODULE_PAUSED },
  { href: "/taller", label: "Órdenes de taller", icon: ClipboardList, paused: false },
  { href: "/garaje/recepcion", label: "Garaje", icon: QrCode, paused: false },
];

const garageNavItems: NavItem[] = [
  { href: "/garaje", label: "Dashboard garaje", icon: LayoutDashboard, paused: false },
  { href: "/garaje/recepcion", label: "Recepción", icon: QrCode, paused: false },
  { href: "/garaje/salida-cobro", label: "Salida y cobro", icon: CircleDollarSign, paused: false },
  { href: "/garaje/patio", label: "Vehículos en patio", icon: Car, paused: false },
  { href: "/garaje/mensualistas", label: "Mensualistas", icon: UserRound, paused: false },
  { href: "/garaje/reportes", label: "Reportes", icon: BarChart3, paused: false },
  { href: "/garaje/configuracion", label: "Configuración garaje", icon: Settings, paused: false },
];

function navActive(pathname: string, href: string): boolean {
  if (href === "/dashboard" || href === "/garaje") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

const SEGMENT_LABEL: Record<string, string> = {
  dashboard: "Inicio",
  clientes: "Clientes",
  inventario: "Inventario",
  vehiculos: "Vehículos",
  modelos: "Catálogo de modelos",
  turnos: "Gestión de pozos",
  taller: "Órdenes de taller",
  garaje: "Garaje",
  recepcion: "Recepción",
  "salida-cobro": "Salida y cobro",
  patio: "Vehículos en patio",
  mensualistas: "Mensualistas",
  reportes: "Reportes",
  configuracion: "Configuración",
  configuracion: "Configuración",
  "checklist-10": "Checklist 10",
};

/** Evita mostrar el id numérico crudo en el breadcrumb (`/inventario/42`, `/clientes/5`). */
const NUMERIC_ID_SEGMENT_RE = /^\d+$/;

function formatSegmentLabel(segment: string, parts: string[], index: number): string {
  const parent = parts[index - 1];
  if (parent === "vehiculos" && segment !== "editar") {
    return "Ficha del vehículo";
  }
  if (NUMERIC_ID_SEGMENT_RE.test(segment)) {
    if (parent === "clientes") return "Ficha del cliente";
    if (parent === "inventario") return "Ficha del producto";
    return "Detalle";
  }
  if (segment === "editar") {
    const grandparent = parts[index - 2];
    if (grandparent === "clientes") return "Editar cliente";
    if (grandparent === "inventario") return "Editar producto";
  }
  return (
    SEGMENT_LABEL[segment] ??
    segment
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ")
  );
}

type Crumb = { label: string; href: string | null };

function breadcrumbsForPath(pathname: string): Crumb[] {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 0) {
    return [{ label: "Inicio", href: null }];
  }
  if (parts.length === 1 && parts[0] === "dashboard") {
    return [{ label: "Inicio", href: null }];
  }

  const out: Crumb[] = [{ label: "Inicio", href: "/dashboard" }];
  let acc = "";
  for (let i = 0; i < parts.length; i++) {
    acc += `/${parts[i]}`;
    const isLast = i === parts.length - 1;
    out.push({
      label: formatSegmentLabel(parts[i], parts, i),
      href: isLast ? null : acc,
    });
  }
  return out;
}

function HeaderBreadcrumb() {
  const pathname = usePathname();
  const items = breadcrumbsForPath(pathname);

  return (
    <nav
      className="flex min-w-0 flex-1 items-center"
      aria-label="Ruta de navegación"
    >
      <ol className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-base leading-snug sm:text-[17px]">
        {items.map((item, i) => (
          <li key={`${item.label}-${i}`} className="flex items-center gap-1.5">
            {i > 0 ? (
              <ChevronRight
                className="h-4 w-4 shrink-0 text-brand-inkFaint"
                strokeWidth={2}
                aria-hidden
              />
            ) : null}
            {item.href ? (
              <Link
                href={item.href}
                className="truncate font-medium text-brand-ink transition-colors hover:text-brand-inkStrong"
              >
                {item.label}
              </Link>
            ) : (
              <span className="truncate font-semibold text-brand-inkStrong">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

function NavLink({
  href,
  label,
  icon: Icon,
  paused,
  badgeText,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  paused?: boolean;
  badgeText?: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const active = !paused && navActive(pathname, href);

  if (paused) {
    return (
      <div
        className="flex cursor-not-allowed items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-brand-inkSubtle"
        title="Módulo en pausa"
      >
        <Icon className="h-[18px] w-[18px] shrink-0 text-brand-inkFaint" strokeWidth={1.75} />
        <span className="min-w-0 flex-1">{label}</span>
        <span className="shrink-0 rounded-md bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-inkMuted">
          Pausa
        </span>
      </div>
    );
  }

  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={`group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
        active
          ? "bg-white text-brand-inkStrong shadow-[0_0_18px_rgba(0,229,255,0.22)] ring-1 ring-slate-200/80"
          : "text-brand-ink hover:bg-white/70 hover:text-brand-inkStrong"
      }`}
    >
      <Icon
        className={`h-[18px] w-[18px] shrink-0 ${
          active ? "text-cian-electrico" : "text-brand-inkSubtle group-hover:text-brand-inkMuted"
        }`}
        strokeWidth={1.75}
      />
      {label}
      {badgeText ? (
        <span className="ml-auto inline-flex items-center gap-2">
          <span className="rounded-md bg-cian-electrico/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-cian-electrico ring-1 ring-cian-electrico/20">
            {badgeText}
          </span>
        </span>
      ) : null}
    </Link>
  );
}

export function AppShell({
  children,
  mode = "erp",
}: Readonly<{ children: React.ReactNode; mode?: "erp" | "garaje" }>) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const configActive = navActive(pathname, "/configuracion");
  const navItems = mode === "garaje" ? garageNavItems : erpNavItems;

  return (
    <div className="relative min-h-screen bg-white text-brand-inkStrong antialiased">
      {mobileOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-slate-900/20 backdrop-blur-sm md:hidden"
          aria-label="Cerrar menú"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh ${SIDEBAR_W} flex-col border-r border-slate-200/90 bg-slate-50 transition-transform duration-200 ease-out ${
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div className="flex shrink-0 items-center justify-between px-5 pb-3 pt-6">
          <Link
            href="/dashboard"
            className="flex items-center gap-3.5"
            onClick={() => setMobileOpen(false)}
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-slate-200/80">
              {mode === "garaje" ? (
                <Car className="h-6 w-6 text-cian-electrico" strokeWidth={1.75} />
              ) : (
                <Droplets className="h-6 w-6 text-cian-electrico" strokeWidth={1.75} />
              )}
            </span>
            <div className="min-w-0 leading-none">
              <p className="text-base font-semibold tracking-tight text-brand-inkStrong">
                {mode === "garaje" ? "Garaje" : "Lubricadora"}
              </p>
              <p className="-mt-1.5 text-sm font-medium tracking-wide text-brand-inkMuted">
                San Gabriel
              </p>
            </div>
          </Link>
          <button
            type="button"
            className="rounded-lg p-2 text-brand-inkMuted hover:bg-white md:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto overscroll-contain px-4 pb-6 pt-2">
          {navItems.map((item) => (
            <NavLink
              key={item.href}
              href={item.href}
              label={item.label}
              icon={item.icon}
              paused={item.paused}
              badgeText={item.badgeText}
              onNavigate={() => setMobileOpen(false)}
            />
          ))}
        </nav>

        <Link
          href="/configuracion"
          onClick={() => setMobileOpen(false)}
          className={`group flex shrink-0 items-center gap-3 border-t border-slate-200/90 px-4 py-4 text-sm font-medium transition-colors ${
            configActive
              ? "bg-white text-brand-inkStrong shadow-[0_0_18px_rgba(0,229,255,0.22)] ring-1 ring-slate-200/80"
              : "text-brand-ink hover:bg-white/70 hover:text-brand-inkStrong"
          }`}
        >
          <Settings
            className={`h-[18px] w-[18px] shrink-0 ${
              configActive ? "text-cian-electrico" : "text-brand-inkSubtle group-hover:text-brand-inkMuted"
            }`}
            strokeWidth={1.75}
            aria-hidden
          />
          <span className="min-w-0 flex-1">Configuración</span>
          {configActive ? (
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-cian-electrico" aria-hidden />
          ) : null}
        </Link>
      </aside>

      <div className={`flex min-h-dvh min-w-0 flex-col bg-white ${SIDEBAR_MARGIN}`}>
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-4 border-b border-slate-200/90 bg-white/90 px-6 backdrop-blur-md md:px-10 lg:px-12">
          <button
            type="button"
            className="rounded-lg p-2 text-brand-ink hover:bg-slate-50 md:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Abrir menú"
          >
            <Menu className="h-5 w-5" strokeWidth={1.75} />
          </button>

          <HeaderBreadcrumb />

          <div className="ml-auto flex shrink-0 items-center gap-3">
            <span
              className="hidden items-center gap-2 text-brand-inkSubtle sm:inline-flex"
              title="Centro de alertas (n8n)"
            >
              <Bell className="h-5 w-5" strokeWidth={1.5} />
            </span>
            <Link
              href="/"
              className="hidden h-10 items-center rounded-lg border border-slate-200/90 bg-white px-4 text-sm font-medium text-brand-ink shadow-sm transition-colors hover:border-slate-300 sm:inline-flex"
            >
              Inicio público
            </Link>
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-brand-ink ring-2 ring-cian-electrico ring-offset-2 ring-offset-white transition-colors hover:bg-slate-200"
              title="Perfil (demo)"
              aria-label="Perfil de usuario"
            >
              SG
            </button>
          </div>
        </header>

        <main className="flex-1 bg-white">{children}</main>
      </div>
    </div>
  );
}
