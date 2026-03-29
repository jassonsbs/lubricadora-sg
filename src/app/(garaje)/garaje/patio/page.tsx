import { GarajePatioView } from "@/components/garaje/garaje-patio-view";
import { listVehiculosEnPatio } from "@/services/garaje-patio.service";

export const metadata = {
  title: "Vehículos en patio · Lubricadora San Gabriel",
};

export default async function GarajePatioPage() {
  const items = await listVehiculosEnPatio();
  return <GarajePatioView items={items} initialNowMs={Date.now()} />;
}
