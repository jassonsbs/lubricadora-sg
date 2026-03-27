import { Settings } from "lucide-react";

export const metadata = {
  title: "Configuración · Lubricadora San Gabriel",
};

export default function ConfiguracionPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-12 md:px-10 md:py-16">
      <Settings className="h-10 w-10 text-brand-inkFaint" strokeWidth={1.5} />
      <h1 className="mt-6 text-2xl font-semibold tracking-tight text-brand-inkStrong">
        Configuración
      </h1>
      <p className="mt-3 text-brand-inkMuted">
        Pozos, usuarios, IVA, webhooks n8n y variables de entorno. Pantalla en construcción.
      </p>
    </div>
  );
}
