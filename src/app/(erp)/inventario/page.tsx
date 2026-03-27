import { InventarioHeaderAndModule } from "./inventario-header-and-module";

export const metadata = {
  title: "Inventario · Lubricadora San Gabriel",
};

/** Módulo 04 — Catálogo `Product`: tabla paginada, búsqueda y filtros. */
export default function InventarioPage() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-10 md:px-10 md:py-14 lg:px-14">
      <InventarioHeaderAndModule />
    </div>
  );
}
