import { GarajeRecepcionView } from "@/components/garaje/garaje-recepcion-view";

export const metadata = {
  title: "Recepción garaje · Lubricadora San Gabriel",
};

export default function GarajeRecepcionPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 pb-16 pt-8 sm:px-8 sm:pb-24 sm:pt-12">
      <GarajeRecepcionView />
    </main>
  );
}
