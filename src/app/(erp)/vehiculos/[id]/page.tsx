import { notFound } from "next/navigation";

import { VehiculoVerView } from "./vehiculo-ver-view";
import { getVehicleForView } from "@/services/vehiculo.service";

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  const v = await getVehicleForView(id);
  if (!v) {
    return { title: "Vehículo no encontrado · Vehículos · Lubricadora San Gabriel" };
  }
  return {
    title: `${v.plate} · Vehículos · Lubricadora San Gabriel`,
  };
}

export default async function VehiculoDetallePage({ params }: PageProps) {
  const { id } = await params;
  const vehicle = await getVehicleForView(id);
  if (!vehicle) notFound();

  return <VehiculoVerView vehicle={vehicle} />;
}
