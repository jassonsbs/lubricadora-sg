import { redirect } from "next/navigation";

export const metadata = {
  title: "Añadir producto · Inventario · Lubricadora San Gabriel",
};

export default function AltaProductoPage() {
  redirect("/inventario/anadir-producto");

  return (
    <div />
  );
}

