import { notFound } from "next/navigation";

import { PRODUCT_TYPE_LABEL } from "@/lib/product-ui";
import { getProductForView } from "@/services/inventario.service";

import { ProductoVerView } from "./producto-ver-view";

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  const p = await getProductForView(id);
  if (!p) {
    return { title: "Producto no encontrado · Inventario · Lubricadora San Gabriel" };
  }
  return {
    title: `${p.name} · Ver · Inventario · Lubricadora San Gabriel`,
    description: `Ficha: ${p.name} · ${p.category} · ${PRODUCT_TYPE_LABEL[p.type]}`,
  };
}

export default async function InventarioProductoVerPage({ params }: PageProps) {
  const { id } = await params;
  const product = await getProductForView(id);
  if (!product) notFound();

  return <ProductoVerView product={product} />;
}
