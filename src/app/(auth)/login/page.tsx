import Link from "next/link";

export const metadata = {
  title: "Iniciar sesión · Lubricadora San Gabriel",
};

/**
 * Placeholder — módulo de autenticación (rutas protegidas).
 * Las rutas ERP viven en `src/app/(erp)/`; aquí irá el flujo de login.
 */
export default function LoginPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-white px-6">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200/90 p-8 text-center shadow-sm">
        <h1 className="text-lg font-semibold text-brand-inkStrong">Acceso interno</h1>
        <p className="mt-2 text-sm text-brand-inkMuted">
          Formulario de inicio de sesión pendiente (NextAuth, Clerk, etc.).
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground"
        >
          Continuar al panel (demo sin auth)
        </Link>
        <Link href="/" className="mt-4 block text-sm text-brand-inkMuted hover:text-brand-inkStrong">
          Volver al inicio público
        </Link>
      </div>
    </div>
  );
}
