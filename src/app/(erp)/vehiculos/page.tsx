import { VehiculosHeaderAndModule } from "./vehiculos-header-and-module";

export const metadata = {
  title: "Vehículos · Lubricadora San Gabriel",
};

/** Módulo — `Vehicle`: listado paginado vinculado a clientes y catálogo de modelos. */
export default function VehiculosPage() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-10 md:px-10 md:py-14 lg:px-14">
      <VehiculosHeaderAndModule />
    </div>
  );
}
