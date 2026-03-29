import { ClientesHeaderAndModule } from "./clientes-header-and-module";

export const metadata = {
  title: "Clientes · Lubricadora San Gabriel",
};

/** Módulo 01 — `Customer`: tabla paginada, búsqueda y filtro por tipo de documento. */
export default function ClientesPage() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-10 md:px-10 md:py-14 lg:px-14">
      <ClientesHeaderAndModule />
    </div>
  );
}
