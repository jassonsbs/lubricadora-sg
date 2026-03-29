import { ModelosHeaderAndModule } from "./modelos-header-and-module";

export const metadata = {
  title: "Catálogo de modelos · Lubricadora San Gabriel",
};

/** Maestro — `CarModelMaster`: listado, búsqueda y exportación. */
export default function ModelosPage() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-10 md:px-10 md:py-14 lg:px-14">
      <ModelosHeaderAndModule />
    </div>
  );
}

