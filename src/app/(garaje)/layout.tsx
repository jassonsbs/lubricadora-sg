import { AppShell } from "@/components/layout/app-shell";

export default function GarajeLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <AppShell mode="garaje">{children}</AppShell>;
}
