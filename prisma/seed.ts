import { IdKind, Prisma, PrismaClient } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";

import { CATEGORY_LABEL_ES, PRODUCT_CATEGORY_ROWS } from "../src/lib/product-catalog-seed-data";
import { profitMarginPercentDecimal } from "../src/lib/product-profit-margin";

const prisma = new PrismaClient();

function connectTypeProduct(
  map: Map<string, number>,
  categoryName: string,
  nameTypeProduct: string,
): Prisma.TypeProductCreateNestedOneWithoutProductsInput {
  const id = map.get(`${categoryName}\0${nameTypeProduct}`);
  if (id === undefined) {
    throw new Error(`Falta TypeProduct: ${categoryName} / ${nameTypeProduct}`);
  }
  return { connect: { id } };
}

/** Categorías + tipos por categoría; devuelve mapa «nombreCategoría\0typeName» → id. */
async function ensureProductCatalog(): Promise<Map<string, number>> {
  // Nombres cortos de UI (variantes largas, guión corto o largo, nombre de migración antigua).
  await prisma.$executeRaw`
    UPDATE "TypeProduct" tp
    SET "name_type_product" = 'Caja (Manual/Valvulina)'
    FROM "ProductCategory" pc
    WHERE tp."categoryId" = pc.id
      AND pc."category_name" = 'Lubricantes'
      AND tp."name_type_product" <> 'Caja (Manual/Valvulina)'
      AND (
        tp."name_type_product" LIKE 'Caja (Manual / Valvulina)%'
        OR tp."name_type_product" = 'Caja (Manual / Valvulina)'
      )
  `;
  await prisma.$executeRaw`
    UPDATE "TypeProduct" tp
    SET "name_type_product" = 'Transmisión (Automatica/7ATF)'
    FROM "ProductCategory" pc
    WHERE tp."categoryId" = pc.id
      AND pc."category_name" = 'Lubricantes'
      AND tp."name_type_product" <> 'Transmisión (Automatica/7ATF)'
      AND (
        tp."name_type_product" LIKE 'Transmisión (Automática / ATF)%'
        OR tp."name_type_product" = 'Transmisión (Automática / ATF)'
      )
  `;

  for (const row of PRODUCT_CATEGORY_ROWS) {
    await prisma.productCategory.upsert({
      where: { categoryName: row.categoryName },
      create: {
        categoryName: row.categoryName,
        sortOrder: row.sortOrder,
      },
      update: {
        sortOrder: row.sortOrder,
      },
    });
  }

  const categories = await prisma.productCategory.findMany();
  const idByNombre = new Map(categories.map((c) => [c.categoryName, c.id]));

  for (const row of PRODUCT_CATEGORY_ROWS) {
    const categoryId = idByNombre.get(row.categoryName);
    if (categoryId === undefined) continue;
    for (const pt of row.productTypes) {
      await prisma.typeProduct.upsert({
        where: {
          categoryId_nameTypeProduct: { categoryId, nameTypeProduct: pt.typeName },
        },
        create: {
          categoryId,
          nameTypeProduct: pt.typeName,
          position: pt.sortOrder,
        },
        update: { position: pt.sortOrder },
      });
    }
  }

  const generalRow = PRODUCT_CATEGORY_ROWS.find(
    (r) => r.categoryName === CATEGORY_LABEL_ES.general,
  );
  const generalCatId = idByNombre.get(CATEGORY_LABEL_ES.general);
  if (generalRow !== undefined && generalCatId !== undefined) {
    const allowed = new Set(generalRow.productTypes.map((p) => p.typeName));
    const keeper = await prisma.typeProduct.findFirst({
      where: { categoryId: generalCatId, nameTypeProduct: { in: [...allowed] } },
    });
    if (keeper === null) {
      throw new Error(`Falta TypeProduct para categoría ${CATEGORY_LABEL_ES.general}`);
    }
    const stale = await prisma.typeProduct.findMany({
      where: {
        categoryId: generalCatId,
        nameTypeProduct: { notIn: [...allowed] },
      },
    });
    if (stale.length > 0) {
      await prisma.$executeRaw`
        UPDATE "Product" p
        SET "typeProductId" = alt.id
        FROM "TypeProduct" stale
        JOIN "ProductCategory" pc_g ON pc_g.id = stale."categoryId" AND pc_g.category_name = ${CATEGORY_LABEL_ES.general}
        JOIN "TypeProduct" alt ON alt.name_type_product = stale.name_type_product
        WHERE stale.name_type_product <> 'General'
          AND p."typeProductId" = stale.id
          AND p."categoryId" <> stale."categoryId"
          AND alt."categoryId" = p."categoryId"
      `;
      await prisma.product.updateMany({
        where: { typeProductId: { in: stale.map((s) => s.id) } },
        data: { typeProductId: keeper.id },
      });
      await prisma.typeProduct.deleteMany({
        where: { id: { in: stale.map((s) => s.id) } },
      });
    }
  }

  const defs = await prisma.typeProduct.findMany({
    include: { category: { select: { categoryName: true } } },
  });
  const map = new Map<string, number>();
  for (const d of defs) {
    map.set(`${d.category.categoryName}\0${d.nameTypeProduct}`, d.id);
  }
  return map;
}

function padSku(n: number) {
  return String(n).padStart(3, "0");
}

async function upsertCustomer(data: {
  idNumber: string;
  idKind: IdKind;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string | null;
  birthday?: Date | null;
  address?: string | null;
  city?: string | null;
  customerType?: string;
}) {
  return prisma.customer.upsert({
    where: { idNumber: data.idNumber },
    create: {
      idKind: data.idKind,
      idNumber: data.idNumber,
      firstName: data.firstName,
      lastName: data.lastName,
      phone: data.phone,
      email: data.email ?? undefined,
      birthday: data.birthday ?? undefined,
      address: data.address ?? undefined,
      city: data.city ?? undefined,
      customerType: data.customerType ?? "Local",
    },
    update: {
      idKind: data.idKind,
      firstName: data.firstName,
      lastName: data.lastName,
      phone: data.phone,
      email: data.email ?? undefined,
      birthday: data.birthday ?? undefined,
      address: data.address ?? undefined,
      city: data.city ?? undefined,
      customerType: data.customerType ?? undefined,
    },
  });
}

async function upsertProduct(sku: string, data: Omit<Prisma.ProductCreateInput, "sku">) {
  const margin = profitMarginPercentDecimal(
    data.priceExcludingTax as Decimal,
    data.costPrice as Decimal,
  );
  const enriched: Omit<Prisma.ProductCreateInput, "sku"> = { ...data, profitMarginPercent: margin };
  return prisma.product.upsert({
    where: { sku },
    create: { ...enriched, sku },
    update: enriched,
  });
}

/**
 * Demo de estados en inventario (alineado con `getStockBadge` en inventario-table):
 * - Descontinuado: `isActive: false`.
 * - Sin stock: activo y `stock === 0`.
 * - Bajo stock: activo, `stock > 0` y `stock < minStock` (aquí `minStock` alto frente a stock bajo).
 * Los ítems `isService` no se alteran.
 */
function applyInventoryScenario(
  index: number,
  data: Omit<Prisma.ProductCreateInput, "sku">,
): Omit<Prisma.ProductCreateInput, "sku"> {
  if (data.isService) {
    return { ...data, isActive: true };
  }

  const discontinued = new Set([0, 9, 18, 27, 36, 45, 54, 63, 72]);
  const outOfStock = new Set([3, 7, 12, 16, 21, 28, 32, 41, 48, 53, 58, 65]);
  const lowStock = new Set([4, 6, 13, 15, 22, 24, 31, 33, 44, 46, 52, 55, 61, 66, 73, 75, 82, 88]);

  const prevMin =
    typeof data.minStock === "number" ? data.minStock : Number(data.minStock ?? 10);

  if (discontinued.has(index)) {
    const remainder = index % 3 === 0 ? 0 : 2 + (index % 6);
    return {
      ...data,
      isActive: false,
      stock: remainder,
      minStock: prevMin,
    };
  }

  if (outOfStock.has(index)) {
    return {
      ...data,
      isActive: true,
      stock: 0,
      minStock: prevMin,
    };
  }

  if (lowStock.has(index)) {
    const stock = 1 + (index % 10);
    return {
      ...data,
      isActive: true,
      stock,
      minStock: Math.max(prevMin, 14),
    };
  }

  return { ...data, isActive: true };
}

/**
 * Subtipo según GUIA_LOCAL_CATEGORIA_TIPO (lubricantes).
 */
function lubricantSubtype(o: { useType: string; base: string }): string {
  const u = o.useType.toLowerCase();
  if (u.includes("transmisión automática")) {
    return "Transmisión (Automatica/7ATF)";
  }
  if (u.includes("caja manual") || u.includes("valvulina")) {
    return "Caja (Manual/Valvulina)";
  }
  if (u.includes("diferencial") || u.includes("corona")) {
    return "Corona (Diferencial)";
  }
  if (u.includes("dirección hidráulica") || o.base === "Dirección") {
    return "Dirección (Hidráulico)";
  }
  if (o.base === "Grasa" || u.includes("chasis") || u.includes("rodamientos")) {
    return "Grasa (Chasis / Rodamientos)";
  }
  if (u.includes("gasolina") && u.includes("diesel")) {
    if (o.base === "Semisintético") return "Motor Semisintético";
    if (o.base === "Mineral") return "Motor Mineral";
    return "Motor Sintético";
  }
  if (u.includes("diesel")) {
    return "Motor Diesel";
  }
  if (o.base === "Mineral") {
    return "Motor Mineral";
  }
  if (o.base === "Semisintético") {
    return "Motor Semisintético";
  }
  return "Motor Sintético";
}

type FilterSeedRow = {
  name: string;
  brand: string;
  role: "Oil" | "Air" | "Cabin" | "Fuel";
  oem: string;
  cross?: string;
  price: string;
  cost: string;
};

function filterSubtype(f: FilterSeedRow, oilIndex: number): string {
  if (f.role === "Oil") {
    return oilIndex < 8 ? "Filtro de Aceite (Blindado/Sellado)" : "Filtro de Aceite (Elemento/Cartucho)";
  }
  if (f.role === "Air") {
    return "Filtro de Aire (Motor)";
  }
  if (f.role === "Cabin") {
    return "Filtro de Aire (Cabina/AC)";
  }
  if (f.role === "Fuel") {
    return f.name.toLowerCase().includes("diesel")
      ? "Filtro de Combustible (Diesel/Trampa)"
      : "Filtro de Combustible (Gasolina)";
  }
  return "Filtro de Aceite (Blindado/Sellado)";
}

function hardwareSpecsString(specs: Record<string, string | number>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(specs)) {
    out[k] = typeof v === "string" ? v : String(v);
  }
  return out;
}

/** 100 productos: lubricantes, filtros, bujías, químicos, ferretería, eléctrico, servicios y repuestos genéricos. */
function buildSeedProducts(typeDefMap: Map<string, number>): Array<{
  sku: string;
  data: Omit<Prisma.ProductCreateInput, "sku">;
}> {
  const td = (categoryName: string, nameTypeProduct: string) =>
    connectTypeProduct(typeDefMap, categoryName, nameTypeProduct);

  const rows: Array<{ sku: string; data: Omit<Prisma.ProductCreateInput, "sku"> }> = [];
  let n = 1;

  const add = (data: Omit<Prisma.ProductCreateInput, "sku">) => {
    rows.push({ sku: `SG-SEED-${padSku(n++)}`, data });
  };

  const loc = (i: number) => `Estante ${String.fromCharCode(65 + (i % 6))}-${(i % 9) + 1}`;

  // —— Lubricantes (30) ——
  const oils: Array<{
    brand: string;
    label: string;
    viscosity: string;
    base: string;
    size: string;
    price: string;
    cost: string;
    useType: string;
  }> = [
    { brand: "Mobil 1", label: "FS", viscosity: "0W-20", base: "Sintético", size: "4 L", price: "42.50", cost: "28.00", useType: "Motor gasolina" },
    { brand: "Mobil 1", label: "ESP", viscosity: "5W-30", base: "Sintético", size: "4 L", price: "44.00", cost: "29.50", useType: "Motor gasolina" },
    { brand: "Castrol", label: "EDGE", viscosity: "5W-30", base: "Sintético", size: "4 L", price: "43.80", cost: "29.00", useType: "Motor gasolina" },
    { brand: "Castrol", label: "GTX", viscosity: "20W-50", base: "Mineral", size: "4 L", price: "22.90", cost: "14.20", useType: "Motor gasolina" },
    { brand: "Shell", label: "Helix Ultra", viscosity: "5W-40", base: "Sintético", size: "4 L", price: "41.00", cost: "27.00", useType: "Motor gasolina" },
    { brand: "Shell", label: "Helix HX5", viscosity: "15W-40", base: "Semisintético", size: "4 L", price: "24.50", cost: "15.80", useType: "Motor gasolina/diesel liviano" },
    { brand: "Valvoline", label: "SynPower", viscosity: "5W-30", base: "Sintético", size: "4 L", price: "39.90", cost: "26.50", useType: "Motor gasolina" },
    { brand: "Valvoline", label: "MaxLife", viscosity: "10W-40", base: "Semisintético", size: "4 L", price: "28.00", cost: "18.00", useType: "Motor alto kilometraje" },
    { brand: "Liqui Moly", label: "Top Tec", viscosity: "5W-30", base: "Sintético", size: "4 L", price: "48.00", cost: "32.00", useType: "Motor gasolina" },
    { brand: "Liqui Moly", label: "Molygen", viscosity: "5W-40", base: "Sintético", size: "4 L", price: "46.50", cost: "31.00", useType: "Motor gasolina" },
    { brand: "Total", label: "Quartz 9000", viscosity: "5W-30", base: "Sintético", size: "4 L", price: "38.50", cost: "25.50", useType: "Motor gasolina" },
    { brand: "Total", label: "Quartz 7000", viscosity: "10W-40", base: "Semisintético", size: "4 L", price: "26.00", cost: "17.00", useType: "Motor gasolina" },
    { brand: "Petronas", label: "Syntium", viscosity: "5W-30", base: "Sintético", size: "4 L", price: "40.00", cost: "26.80", useType: "Motor gasolina" },
    { brand: "Repsol", label: "Elite", viscosity: "5W-30", base: "Sintético", size: "4 L", price: "37.50", cost: "24.50", useType: "Motor gasolina" },
    { brand: "Repsol", label: "Racing", viscosity: "10W-60", base: "Sintético", size: "4 L", price: "52.00", cost: "35.00", useType: "Motor alto rendimiento" },
    { brand: "Motul", label: "8100 X-cess", viscosity: "5W-40", base: "Sintético", size: "4 L", price: "55.00", cost: "37.00", useType: "Motor gasolina" },
    { brand: "Motul", label: "Specific", viscosity: "0W-30", base: "Sintético", size: "4 L", price: "54.00", cost: "36.50", useType: "Motor gasolina" },
    { brand: "Mobil", label: "Delvac MX", viscosity: "15W-40", base: "Mineral", size: "4 L", price: "27.00", cost: "17.50", useType: "Motor diesel liviano" },
    { brand: "Shell", label: "Rimula R4", viscosity: "15W-40", base: "Mineral", size: "4 L", price: "26.50", cost: "17.20", useType: "Motor diesel" },
    { brand: "Castrol", label: "Transmax", viscosity: "ATF Dex/Merc", base: "ATF", size: "946 ml", price: "12.50", cost: "7.80", useType: "Transmisión automática" },
    { brand: "Valvoline", label: "MaxLife ATF", viscosity: "ATF Multi", base: "ATF", size: "946 ml", price: "13.20", cost: "8.40", useType: "Transmisión automática" },
    { brand: "Mobil", label: "ATF D/M", viscosity: "ATF", base: "ATF", size: "946 ml", price: "11.90", cost: "7.50", useType: "Transmisión automática" },
    { brand: "Castrol", label: "Manual EP", viscosity: "80W-90", base: "Transmisión manual", size: "946 ml", price: "10.50", cost: "6.60", useType: "Caja manual / valvulina" },
    { brand: "Mobil", label: "Synthetic Gear", viscosity: "75W-90", base: "Sintético", size: "946 ml", price: "18.00", cost: "11.50", useType: "Diferencial / corona" },
    { brand: "Valvoline", label: "Gear Oil", viscosity: "80W-90", base: "Mineral", size: "946 ml", price: "9.80", cost: "6.20", useType: "Diferencial" },
    { brand: "Pennzoil", label: "ATF+4", viscosity: "ATF+4", base: "ATF", size: "946 ml", price: "14.00", cost: "9.00", useType: "Transmisión automática Chrysler" },
    { brand: "Havoline", label: "ATF Mercon V", viscosity: "ATF", base: "ATF", size: "946 ml", price: "12.80", cost: "8.10", useType: "Transmisión automática Ford" },
    { brand: "Castrol", label: "Transmax DEXRON VI", viscosity: "ATF", base: "ATF", size: "946 ml", price: "13.50", cost: "8.60", useType: "Transmisión automática GM" },
    { brand: "Mobil", label: "Fluid 424", viscosity: "Hidráulico", base: "Dirección", size: "946 ml", price: "8.90", cost: "5.50", useType: "Dirección hidráulica" },
    { brand: "WD-40", label: "Specialist", viscosity: "Grasa litio", base: "Grasa", size: "400 g", price: "7.50", cost: "4.80", useType: "Chasis / rodamientos" },
  ];

  oils.forEach((o, i) => {
    add({
      name: `Aceite ${o.brand} ${o.label} ${o.viscosity} (${o.size})`,
      brand: o.brand,
    category: { connect: { categoryName: CATEGORY_LABEL_ES.lubricantes } },
    typeProduct: td(CATEGORY_LABEL_ES.lubricantes, lubricantSubtype(o)),
    isService: false,
      costPrice: new Decimal(o.cost),
      priceExcludingTax: new Decimal(o.price),
    taxRate: new Decimal("0.15"),
      stock: 12 + (i % 40),
      minStock: 8,
      location: loc(i),
      barcode: `7703001${String(1000 + i).padStart(5, "0")}`,
      attributes: {
        viscosity: o.viscosity,
        baseType: o.base,
        containerSize: o.size,
        useType: o.useType,
        subtype: lubricantSubtype(o),
      } satisfies Prisma.InputJsonValue,
    });
  });

  // —— Filtros (22) ——
  const filters: FilterSeedRow[] = [
    { name: "Filtro aceite Mann W 712/73", brand: "Mann", role: "Oil", oem: "W712/73", cross: "PH7317", price: "9.50", cost: "5.80" },
    { name: "Filtro aceite Bosch P3325", brand: "Bosch", role: "Oil", oem: "P3325", cross: "ML1002", price: "8.90", cost: "5.40" },
    { name: "Filtro aceite Fram PH6607", brand: "Fram", role: "Oil", oem: "PH6607", price: "7.80", cost: "4.70" },
    { name: "Filtro aceite Wix WL7134", brand: "Wix", role: "Oil", oem: "WL7134", cross: "OC534", price: "9.20", cost: "5.60" },
    { name: "Filtro aceite Motorcraft FL-910S", brand: "Motorcraft", role: "Oil", oem: "FL-910S", price: "11.00", cost: "6.80" },
    { name: "Filtro aceite AC Delco PF2257G", brand: "AC Delco", role: "Oil", oem: "PF2257G", price: "10.50", cost: "6.40" },
    { name: "Filtro aceite Toyota 90915-YZZD3", brand: "Toyota", role: "Oil", oem: "90915-YZZD3", price: "12.00", cost: "7.50" },
    { name: "Filtro aceite Honda 15400-PLM-A02", brand: "Honda", role: "Oil", oem: "15400-PLM-A02", price: "13.20", cost: "8.10" },
    { name: "Filtro aire Mann C 27 192", brand: "Mann", role: "Air", oem: "C27192", cross: "CA10001", price: "18.00", cost: "11.00" },
    { name: "Filtro aire Bosch S0129", brand: "Bosch", role: "Air", oem: "S0129", price: "16.50", cost: "10.00" },
    { name: "Filtro aire Fram CA9997", brand: "Fram", role: "Air", oem: "CA9997", price: "15.00", cost: "9.20" },
    { name: "Filtro aire Wix WA10086", brand: "Wix", role: "Air", oem: "WA10086", price: "17.20", cost: "10.50" },
    { name: "Filtro aire K&N 33-2304", brand: "K&N", role: "Air", oem: "33-2304", price: "65.00", cost: "45.00" },
    { name: "Filtro cabina Mann CU 22 001", brand: "Mann", role: "Cabin", oem: "CU22001", price: "14.50", cost: "8.90" },
    { name: "Filtro cabina Bosch R5537", brand: "Bosch", role: "Cabin", oem: "R5537", price: "13.80", cost: "8.40" },
    { name: "Filtro cabina Wix WP9293", brand: "Wix", role: "Cabin", oem: "WP9293", price: "14.00", cost: "8.60" },
    { name: "Filtro cabina Fram CF10134", brand: "Fram", role: "Cabin", oem: "CF10134", price: "12.90", cost: "7.90" },
    { name: "Filtro combustible Mann WK 820/1", brand: "Mann", role: "Fuel", oem: "WK820/1", price: "11.50", cost: "7.00" },
    { name: "Filtro combustible Bosch F026402083", brand: "Bosch", role: "Fuel", oem: "F026402083", price: "10.80", cost: "6.60" },
    { name: "Filtro combustible Wix WF10112", brand: "Wix", role: "Fuel", oem: "WF10112", price: "12.20", cost: "7.40" },
    { name: "Filtro combustible diesel Mann WK 842", brand: "Mann", role: "Fuel", oem: "WK842", price: "22.00", cost: "14.00" },
    { name: "Filtro aceite UFI 23.265.00", brand: "UFI", role: "Oil", oem: "23.265.00", price: "8.50", cost: "5.20" },
  ];

  let oilFilterSeq = 0;
  filters.forEach((f, i) => {
    const oilIdx = f.role === "Oil" ? oilFilterSeq++ : 0;
    add({
      name: f.name,
      brand: f.brand,
    category: { connect: { categoryName: CATEGORY_LABEL_ES.filtros } },
    typeProduct: td(CATEGORY_LABEL_ES.filtros, filterSubtype(f, f.role === "Oil" ? oilIdx : 0)),
    isService: false,
      costPrice: new Decimal(f.cost),
      priceExcludingTax: new Decimal(f.price),
      taxRate: new Decimal("0.15"),
      stock: 20 + (i % 25),
      minStock: 6,
      location: loc(i + 30),
      oemReference: f.oem,
      barcode: `7703002${String(1000 + i).padStart(5, "0")}`,
      attributes: {
        filterCategory: f.role,
        oemCode: f.oem,
        crossReference: f.cross ?? f.brand,
        subtype: filterSubtype(f, f.role === "Oil" ? oilIdx : 0),
      } satisfies Prisma.InputJsonValue,
    });
  });

  // —— Bujías (10) ——
  const plugs: Array<{ name: string; brand: string; oem: string; price: string; cost: string }> = [
    { name: "Bujía NGK Laser Iridium ILKAR7B11", brand: "NGK", oem: "ILKAR7B11", price: "14.00", cost: "8.50" },
    { name: "Bujía NGK Platinum BKR6EGP", brand: "NGK", oem: "BKR6EGP", price: "8.50", cost: "5.20" },
    { name: "Bujía NGK Estándar BKR6E-11", brand: "NGK", oem: "BKR6E-11", price: "4.20", cost: "2.50" },
    { name: "Bujía Denso Iridium IK22", brand: "Denso", oem: "IK22", price: "15.50", cost: "9.40" },
    { name: "Bujía Denso Platinum PK20TT", brand: "Denso", oem: "PK20TT", price: "9.80", cost: "6.00" },
    { name: "Bujía Denso Estándar K20PR-U11", brand: "Denso", oem: "K20PR-U11", price: "4.50", cost: "2.70" },
    { name: "Bujía Bosch Doble Iridium FR7LII33U", brand: "Bosch", oem: "FR7LII33U", price: "12.00", cost: "7.30" },
    { name: "Bujía Bosch Platino FR8NP", brand: "Bosch", oem: "FR8NP", price: "7.20", cost: "4.40" },
    { name: "Bujía Champion Copper RC12YC", brand: "Champion", oem: "RC12YC", price: "3.80", cost: "2.30" },
    { name: "Bujía Autolite XP Iridium XP5683", brand: "Autolite", oem: "XP5683", price: "10.50", cost: "6.40" },
  ];
  plugs.forEach((p, i) => {
    add({
      name: p.name,
      brand: p.brand,
      category: { connect: { categoryName: CATEGORY_LABEL_ES.repuestos } },
      typeProduct: td(CATEGORY_LABEL_ES.repuestos, "Bujías (Cobre, Iridium, Platino)"),
      isService: false,
      costPrice: new Decimal(p.cost),
      priceExcludingTax: new Decimal(p.price),
      taxRate: new Decimal("0.15"),
      stock: 40 + i * 3,
      minStock: 16,
      location: loc(i + 52),
      oemReference: p.oem,
      barcode: `7703003${String(1000 + i).padStart(5, "0")}`,
      attributes: {
        compatibility: "Gasolina multipunto",
        position: "Motor",
        techSpecs: p.oem,
        subSystem: "Encendido",
        subtype: "Bujías (Cobre, Iridium, Platino)",
      } satisfies Prisma.InputJsonValue,
    });
  });

  // —— Químicos / aditivos (15) —— subtipo = GUIA sección 3
  const chems: Array<{
    name: string;
    brand: string;
    fn: string;
    vol: string;
    price: string;
    cost: string;
    subtype: string;
  }> = [
    {
      name: "Refrigerante concentrado G12++ (1 L)",
      brand: "Febi",
      fn: "Anticongelante",
      vol: "1 L",
      price: "9.50",
      cost: "5.80",
      subtype: "Refrigerante / Anticongelante (G11, G12, G13)",
    },
    {
      name: "Refrigerante listo uso G13 (3.78 L)",
      brand: "Prestone",
      fn: "Anticongelante",
      vol: "3.78 L",
      price: "18.00",
      cost: "11.50",
      subtype: "Refrigerante / Anticongelante (G11, G12, G13)",
    },
    {
      name: "Líquido de frenos DOT 4 (500 ml)",
      brand: "Brembo",
      fn: "Frenos",
      vol: "500 ml",
      price: "6.80",
      cost: "4.10",
      subtype: "Líquido de Frenos (DOT 3, DOT 4)",
    },
    {
      name: "Líquido de frenos DOT 4 LV (355 ml)",
      brand: "ATE",
      fn: "Frenos",
      vol: "355 ml",
      price: "7.50",
      cost: "4.60",
      subtype: "Líquido de Frenos (DOT 3, DOT 4)",
    },
    {
      name: "Limpiador inyectores (300 ml)",
      brand: "Liqui Moly",
      fn: "Aditivo combustible",
      vol: "300 ml",
      price: "12.00",
      cost: "7.50",
      subtype: "Limpiador de Inyectores",
    },
    {
      name: "Engine flush (300 ml)",
      brand: "STP",
      fn: "Limpieza interna",
      vol: "300 ml",
      price: "8.90",
      cost: "5.40",
      subtype: "Limpiador Interno (Engine Flush)",
    },
    {
      name: "Limpia carburador / cuerpo aceleración (312 g)",
      brand: "CRC",
      fn: "Limpieza",
      vol: "312 g",
      price: "9.20",
      cost: "5.60",
      subtype: "Limpia Carburadores / Cuerpo de Aceleración",
    },
    {
      name: "Aflojatodo penetrante (400 ml)",
      brand: "WD-40",
      fn: "Penetrante",
      vol: "400 ml",
      price: "8.50",
      cost: "5.20",
      subtype: "Aflojatodo / Penetrante",
    },
    {
      name: "Concentrado limpiaparabrisas (1 L)",
      brand: "Rain-X",
      fn: "Parabrisas",
      vol: "1 L",
      price: "5.50",
      cost: "3.30",
      subtype: "Limpia Parabrisas (Concentrado)",
    },
    {
      name: "Aditivo transmisión automática (354 ml)",
      brand: "Lubegard",
      fn: "ATF aditivo",
      vol: "354 ml",
      price: "16.00",
      cost: "10.00",
      subtype: "Limpia Carburadores / Cuerpo de Aceleración",
    },
    {
      name: "Tratamiento aceite con cerámica (300 ml)",
      brand: "Ceratec",
      fn: "Protección motor",
      vol: "300 ml",
      price: "22.00",
      cost: "14.00",
      subtype: "Limpiador Interno (Engine Flush)",
    },
    {
      name: "Octane booster (354 ml)",
      brand: "104+",
      fn: "Combustible",
      vol: "354 ml",
      price: "11.50",
      cost: "7.00",
      subtype: "Limpiador de Inyectores",
    },
    {
      name: "Desengrasante motor (650 ml)",
      brand: "Gunk",
      fn: "Limpieza",
      vol: "650 ml",
      price: "7.80",
      cost: "4.80",
      subtype: "Limpia Carburadores / Cuerpo de Aceleración",
    },
    {
      name: "Sellador radiador (325 ml)",
      brand: "Bars Leaks",
      fn: "Sellado fugas",
      vol: "325 ml",
      price: "10.00",
      cost: "6.10",
      subtype: "Refrigerante / Anticongelante (G11, G12, G13)",
    },
    {
      name: "Aditivo diesel antihumos (1 L)",
      brand: "Wynns",
      fn: "Diesel",
      vol: "1 L",
      price: "14.50",
      cost: "8.90",
      subtype: "Limpiador de Inyectores",
    },
  ];
  chems.forEach((c, i) => {
    add({
      name: c.name,
      brand: c.brand,
      category: { connect: { categoryName: CATEGORY_LABEL_ES.aditivos } },
      typeProduct: td(CATEGORY_LABEL_ES.aditivos, c.subtype),
      isService: false,
      costPrice: new Decimal(c.cost),
      priceExcludingTax: new Decimal(c.price),
      taxRate: new Decimal("0.15"),
      stock: 18 + (i % 20),
      minStock: 6,
      location: loc(i + 62),
      barcode: `7703004${String(1000 + i).padStart(5, "0")}`,
      attributes: {
        function: c.fn,
        application: "Automotriz",
        volume: c.vol,
        useType: "Según instructivo del fabricante",
        subtype: c.subtype,
      } satisfies Prisma.InputJsonValue,
    });
  });

  // —— Ferretería / tornillería (10) —— categoría «Pernos y Tornillería»
  const hw: Array<{
    name: string;
    brand: string;
    subtype: string;
    specs: Record<string, string | number>;
    price: string;
    cost: string;
  }> = [
    {
      name: "Perno cárter M14 x 1.5 (cabeza 17)",
      brand: "Genérico",
      subtype: "Perno de Cárter (Tapón de Aceite)",
      specs: { size: 14, threadPitch: 1.5, length: 25, grade: "8.8", headType: "Hex" },
      price: "1.20",
      cost: "0.55",
    },
    {
      name: "Arandela cobre 14 mm (10 u)",
      brand: "Genérico",
      subtype: "Arandela de Cobre",
      specs: { size: 14, grade: "Cu", headType: "Sellado aceite" },
      price: "3.50",
      cost: "1.80",
    },
    {
      name: "Abrazadera 16-27 mm inox (2 u)",
      brand: "Genérico",
      subtype: "Abrazaderas Metálicas",
      specs: { size: 16, length: 27, grade: "Inox", headType: "Worm gear" },
      price: "2.80",
      cost: "1.40",
    },
    {
      name: "Tornillo hex M8 x 1.25 x 25 (100 u)",
      brand: "Genérico",
      subtype: "Tornillería General",
      specs: { size: 8, threadPitch: 1.25, length: 25, grade: "8.8" },
      price: "6.00",
      cost: "3.20",
    },
    {
      name: "Perno rueda M12 x 1.5 x 45",
      brand: "Genérico",
      subtype: "Pernos de Llanta",
      specs: { size: 12, threadPitch: 1.5, length: 45, grade: "10.9" },
      price: "2.50",
      cost: "1.20",
    },
    {
      name: "Tuerca autoblocante M10 x 1.25 (10 u)",
      brand: "Genérico",
      subtype: "Tornillería General",
      specs: { size: 10, threadPitch: 1.25, grade: "8" },
      price: "2.20",
      cost: "1.10",
    },
    {
      name: "Arandela plana M12 zinc (20 u)",
      brand: "Genérico",
      subtype: "Arandela de Aluminio / Goma",
      specs: { size: 12, grade: "Zinc" },
      price: "1.80",
      cost: "0.90",
    },
    {
      name: "Tornillo allen M6 x 1.0 x 20 (50 u)",
      brand: "Genérico",
      subtype: "Tornillería General",
      specs: { size: 6, threadPitch: 1, length: 20, headType: "Allen" },
      price: "4.50",
      cost: "2.30",
    },
    {
      name: "Kit surtido abrazaderas (30 pzas)",
      brand: "Genérico",
      subtype: "Abrazaderas Metálicas",
      specs: { grade: "Mixto", headType: "Abrazadera" },
      price: "9.90",
      cost: "5.50",
    },
    {
      name: "Perno de escape M10 x 1.25 x 35",
      brand: "Genérico",
      subtype: "Tornillería General",
      specs: { size: 10, threadPitch: 1.25, length: 35, grade: "8.8" },
      price: "1.90",
      cost: "0.95",
    },
  ];
  hw.forEach((h, i) => {
    add({
      name: h.name,
      brand: h.brand,
      category: { connect: { categoryName: CATEGORY_LABEL_ES.pernosYFijaciones } },
      typeProduct: td(CATEGORY_LABEL_ES.pernosYFijaciones, h.subtype),
      isService: false,
      costPrice: new Decimal(h.cost),
      priceExcludingTax: new Decimal(h.price),
      taxRate: new Decimal("0.15"),
      stock: 50 + i * 5,
      minStock: 15,
      location: loc(i + 77),
      barcode: `7703005${String(1000 + i).padStart(5, "0")}`,
      attributes: {
        ...hardwareSpecsString(h.specs),
        subtype: h.subtype,
      } satisfies Prisma.InputJsonValue,
    });
  });

  // —— Eléctrico (5) —— categoría comercial «Eléctrico» (alta en inventario-product-form)
  const elec: Array<{
    name: string;
    brand: string;
    ref: string;
    price: string;
    cost: string;
    subtype: string;
    position: string;
    subSystem: string;
  }> = [
    {
      name: "Foco halógeno H4 60/55W P43t",
      brand: "Philips",
      ref: "12342",
      price: "8.50",
      cost: "5.20",
      subtype: "Focos / Iluminación (H1, H4, H7, LED)",
      position: "Óptica delantera",
      subSystem: "Iluminación",
    },
    {
      name: "Foco halógeno H7 55W Px26d",
      brand: "Osram",
      ref: "64210",
      price: "9.00",
      cost: "5.50",
      subtype: "Focos / Iluminación (H1, H4, H7, LED)",
      position: "Óptica delantera",
      subSystem: "Iluminación",
    },
    {
      name: "Fusible mini 15A (5 u)",
      brand: "Bussmann",
      ref: "ATM-15",
      price: "2.50",
      cost: "1.20",
      subtype: "Fusibles Automotrices",
      position: "Caja de fusibles",
      subSystem: "Eléctrico",
    },
    {
      name: "Fusible mediano 20A (3 u)",
      brand: "Littelfuse",
      ref: "ATO-20",
      price: "2.20",
      cost: "1.10",
      subtype: "Fusibles Automotrices",
      position: "Caja de fusibles",
      subSystem: "Eléctrico",
    },
    {
      name: "Relé 4 pines 12V 40A",
      brand: "Tyco",
      ref: "VF4-11F13",
      price: "4.80",
      cost: "2.90",
      subtype: "Relés y conmutación (12V)",
      position: "Tablero / motor",
      subSystem: "Eléctrico",
    },
  ];
  elec.forEach((e, i) => {
    add({
      name: e.name,
      brand: e.brand,
      category: { connect: { categoryName: CATEGORY_LABEL_ES.electrico } },
      typeProduct: td(CATEGORY_LABEL_ES.electrico, e.subtype),
      isService: false,
      costPrice: new Decimal(e.cost),
      priceExcludingTax: new Decimal(e.price),
    taxRate: new Decimal("0.15"),
      stock: 30 + i * 8,
      minStock: 10,
      location: loc(i + 87),
      oemReference: e.ref,
      barcode: `7703006${String(1000 + i).padStart(5, "0")}`,
      attributes: {
        compatibility: "Según aplicación por vehículo",
        position: e.position,
        techSpecs: e.ref,
        subSystem: e.subSystem,
        subtype: e.subtype,
      } satisfies Prisma.InputJsonValue,
    });
  });

  // —— Servicios (5) ——
  const services = [
    { name: "Mano de obra cambio de aceite y filtro", price: "12.00" },
    { name: "Lavado express (solo exterior)", price: "8.00" },
    { name: "Lavado completo (chasis, motor y carrocería)", price: "25.00" },
    { name: "Engrase general de chasis", price: "10.00" },
    { name: "Chequeo preventivo 10 puntos", price: "15.00" },
  ];
  const serviceSubtypes = [
    "Mano de Obra Cambio Aceite",
    "Lavado Express (Solo Exterior)",
    "Lavado Completo (Chasis, Motor y Carrocería)",
    "Engrase General de Chasis",
    "Chequeo Preventivo 10 Puntos",
  ] as const;
  services.forEach((s, i) => {
    add({
      name: s.name,
    brand: "Taller",
      category: { connect: { categoryName: CATEGORY_LABEL_ES.servicio } },
    typeProduct: td(CATEGORY_LABEL_ES.servicio, serviceSubtypes[i] ?? "Mano de Obra Cambio Aceite"),
    isService: true,
    costPrice: new Decimal("0"),
      priceExcludingTax: new Decimal(s.price),
    taxRate: new Decimal("0.15"),
    stock: 999,
    minStock: 0,
    location: "—",
      barcode: `779${String(3020000000 + i)}`,
      attributes: {
        subtype: serviceSubtypes[i] ?? "Mano de Obra Cambio Aceite",
      } satisfies Prisma.InputJsonValue,
    });
  });

  // —— Repuestos generales (3) ——
  const general = [
    { name: "Pastillas freno delanteras (juego) — cerámica", brand: "Bendix", price: "45.00", cost: "28.00", ref: "DBP-1201" },
    { name: "Correa poly-V 6PK1875", brand: "Gates", price: "22.00", cost: "14.00", ref: "6PK1875" },
    { name: "Shampoo carrocería pH neutro (1 L)", brand: "Meguiar's", price: "11.00", cost: "6.80", ref: "G-7164" },
  ];
  general.forEach((g, i) => {
    if (i === 2) {
      add({
        name: g.name,
        brand: g.brand,
        category: { connect: { categoryName: CATEGORY_LABEL_ES.limpieza } },
        typeProduct: td(CATEGORY_LABEL_ES.limpieza, "Shampoo para Carrocería"),
        isService: false,
        costPrice: new Decimal(g.cost),
        priceExcludingTax: new Decimal(g.price),
        taxRate: new Decimal("0.15"),
        stock: 10 + i * 4,
        minStock: 4,
        location: loc(i + 92),
        oemReference: g.ref,
        barcode: `7703007${String(1000 + i).padStart(5, "0")}`,
        attributes: {
          saleFormat: "1 L",
          material: "Líquido",
          scent: "Cítrico suave",
          subtype: "Shampoo para Carrocería",
        } satisfies Prisma.InputJsonValue,
      });
      return;
    }

    add({
      name: g.name,
      brand: g.brand,
      category: { connect: { categoryName: CATEGORY_LABEL_ES.repuestos } },
      typeProduct: td(
        CATEGORY_LABEL_ES.repuestos,
        i === 0 ? "Pastillas de Freno" : "Bandas / Correas (Alternador/AC)",
      ),
      isService: false,
      costPrice: new Decimal(g.cost),
      priceExcludingTax: new Decimal(g.price),
      taxRate: new Decimal("0.15"),
      stock: 10 + i * 4,
      minStock: 4,
      location: loc(i + 92),
      oemReference: g.ref,
      barcode: `7703007${String(1000 + i).padStart(5, "0")}`,
      attributes:
        i === 0
          ? ({
              compatibility: "Consultar aplicación por vehículo",
              position: "Freno delantero",
              techSpecs: g.ref,
              subSystem: "Frenos",
              subtype: "Pastillas de Freno",
            } satisfies Prisma.InputJsonValue)
          : ({
              compatibility: "Consultar aplicación por vehículo",
              position: "Motor / accesorios",
              techSpecs: g.ref,
              subSystem: "Motor",
              subtype: "Bandas / Correas (Alternador/AC)",
            } satisfies Prisma.InputJsonValue),
    });
  });

  if (rows.length !== 100) {
    throw new Error(`Se esperaban 100 productos seed, hay ${rows.length}`);
  }
  return rows;
}

const FIRST_NAMES = [
  "María", "Juan", "Ana", "Carlos", "Laura", "Pedro", "Andrea", "Luis", "Patricia", "Diego",
  "Carmen", "Jorge", "Gabriela", "Fernando", "Daniela", "Ricardo", "Valeria", "Miguel", "Paula", "Roberto",
  "Sofía", "Javier", "Natalia", "Andrés", "Camila", "Francisco", "Isabel", "Esteban", "Lucía", "Manuel",
  "Daniel", "Alejandra", "Sebastián", "Carolina", "Óscar", "Mariana", "Alberto", "Verónica", "Raúl", "Claudia",
  "Hugo", "Mónica", "Iván", "Rosa", "Eduardo", "Silvia", "Felipe", "Teresa", "Álvaro", "Beatriz",
  "César", "Adriana", "Gonzalo", "Lorena", "Ramón", "Pilar", "Víctor", "Elena", "Sergio", "Cristina",
  "Tomás", "Inés", "Emilio", "Marta", "Rubén", "Nuria", "Pablo", "Alicia", "Jaime", "Rocío",
  "Ángel", "Mercedes", "Enrique", "Dolores", "Salvador", "Raquel", "Antonio", "Julia", "Marcos", "Eva",
  "Nicolás", "Irene", "Rodrigo", "Helena", "Martín", "Lidia", "Gabriel", "Olga", "Héctor", "Elisa",
  "Samuel", "Aurora", "Bruno", "Cecilia", "Mateo", "Noelia", "Ignacio", "Yolanda", "David", "Esperanza",
];

const LAST_NAMES = [
  "García", "Rodríguez", "Martínez", "López", "González", "Pérez", "Sánchez", "Ramírez", "Torres", "Flores",
  "Rivera", "Gómez", "Díaz", "Herrera", "Vargas", "Castro", "Morales", "Ortiz", "Silva", "Rojas",
  "Mendoza", "Cruz", "Reyes", "Jiménez", "Ruiz", "Aguilar", "Medina", "Castillo", "Romero", "Moreno",
  "Álvarez", "Gutiérrez", "Chávez", "Ramos", "Peña", "Delgado", "Vega", "Guerrero", "Contreras", "Salazar",
  "Fuentes", "Espinoza", "Valencia", "Campos", "Navarro", "León", "Paredes", "Cárdenas", "Acosta", "Mejía",
  "Figueroa", "Bustos", "Cordero", "Ponce", "Villavicencio", "Zambrano", "Benítez", "Cedeño", "Moya", "Jaramillo",
  "Alvarado", "Bonilla", "Carrión", "Dueñas", "Estrella", "Franco", "Gavilanes", "Hurtado", "Ibarra", "Jumbo",
  "Lara", "Macías", "Narváez", "Ochoa", "Palacios", "Quezada", "Rivadeneira", "Santos", "Tapia", "Ureña",
  "Vallejo", "Yánez", "Zavala", "Arregui", "Bravo", "Calderón", "Domínguez", "Escobar", "Freire", "Gallegos",
  "Hidalgo", "Iguales", "Jácome", "Kuri", "Llumiquinga", "Mosquera", "Núñez", "Ordoñez", "Pazmiño", "Quishpe",
];

const STREETS = [
  "Av. Amazonas", "Av. 10 de Agosto", "Av. Simón Bolívar", "Calle Guayaquil", "Calle Olmedo",
  "Av. Patria", "Calle Juan Montalvo", "Av. República", "Calle Sucre", "Av. Colón",
];

const CITIES = ["Quito", "Guayaquil", "Cuenca", "Ambato", "Manta", "Santo Domingo", "Machala", "Loja", "Riobamba", "Esmeraldas"];

function buildCustomers() {
  const types = ["Local", "Frecuente", "Corporativo", "Mayorista", "Nuevo"];
  const out: Array<Parameters<typeof upsertCustomer>[0]> = [];

  for (let i = 0; i < 100; i++) {
    const fn = FIRST_NAMES[i % FIRST_NAMES.length];
    const ln = LAST_NAMES[(i * 7) % LAST_NAMES.length];
    const isRuc = i % 6 === 0;
    const idKind = isRuc ? IdKind.Ruc : IdKind.Cedula;
    const idNumber = isRuc
      ? `179${String(1725607000 + i).padStart(10, "0")}`.slice(0, 13)
      : `09${String(10001234 + i * 7919).padStart(8, "0")}`.slice(0, 10);

    const phone = `+5939${String(20000000 + i * 137).slice(-8)}`;
    const withEmail = i % 4 !== 0;
    const withBirth = i % 3 === 0;
    const withAddress = i % 5 !== 0;

    const year = 1970 + (i % 35);
    const month = 1 + (i % 12);
    const day = 1 + (i % 28);
    const birthday = withBirth ? new Date(Date.UTC(year, month - 1, day)) : null;

    const cityName = CITIES[i % CITIES.length]!;
    const address = withAddress
      ? `${STREETS[i % STREETS.length]} N${100 + (i % 900)}`
      : null;

    const email = withEmail
      ? `${fn.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")}.${ln.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")}${i}@cliente.demo.local`
      : null;

    const legalName = isRuc ? `${fn} ${ln} Cía. Ltda.` : undefined;

    out.push({
      idKind,
      idNumber,
      firstName: isRuc ? legalName!.split(" ")[0]! : fn,
      lastName: isRuc ? legalName!.replace(/^[^\s]+\s/, "") : ln,
      phone,
      email,
      birthday,
      address,
      city: cityName,
      customerType: types[i % types.length],
    });
  }

  return out;
}

async function main() {
  const typeDefMap = await ensureProductCatalog();
  const products = buildSeedProducts(typeDefMap);
  for (let i = 0; i < products.length; i++) {
    const { sku, data } = products[i]!;
    await upsertProduct(sku, applyInventoryScenario(i, data));
  }

  const customers = buildCustomers();
  for (const c of customers) {
    await upsertCustomer(c);
  }

  console.log(`Seed OK: ${products.length} productos, ${customers.length} clientes.`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
