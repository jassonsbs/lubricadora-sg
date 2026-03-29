import { GarajeDashboardView } from "@/components/garaje/garaje-dashboard-view";
import { getGarajeDashboardData } from "@/services/garaje-dashboard.service";

export const metadata = {
  title: "Dashboard garaje · Lubricadora San Gabriel",
};

export default async function GarajeHubPage() {
  const data = await getGarajeDashboardData();
  return <GarajeDashboardView data={data} />;
}
