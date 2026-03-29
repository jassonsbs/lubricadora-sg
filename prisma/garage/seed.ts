import { PrismaClient } from ".prisma/client-garage";

const prisma = new PrismaClient();

async function deleteSubscriptionPaymentsForVehicleIds(ids: number[]) {
  if (ids.length === 0) return;
  try {
    await prisma.garageSubscriptionPayment.deleteMany({ where: { vehicleId: { in: ids } } });
  } catch (e: unknown) {
    // BD sin migración que crea GarageSubscriptionPayment
    if (typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "P2021") return;
    throw e;
  }
}

let warnedMissingSubscriptionPaymentTable = false;

async function createSubscriptionPaymentSafe(
  data: Parameters<typeof prisma.garageSubscriptionPayment.create>[0]["data"],
) {
  try {
    await prisma.garageSubscriptionPayment.create({ data });
  } catch (e: unknown) {
    if (typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "P2021") {
      if (!warnedMissingSubscriptionPaymentTable) {
        warnedMissingSubscriptionPaymentTable = true;
        console.warn(
          "[seed garaje] Tabla GarageSubscriptionPayment ausente: omitiendo pagos demo. Aplique migraciones: npm run db:garage:migrate:deploy",
        );
      }
      return;
    }
    throw e;
  }
}

/** Placas de demostración re-creadas en cada seed (prefijo DEM). */
const DEMO_PLATE_PREFIX = "DEM";

async function cleanupDemoByPrefix() {
  const demoVehicles = await prisma.garageVehicle.findMany({
    where: { plate: { startsWith: DEMO_PLATE_PREFIX } },
    select: { id: true },
  });
  const ids = demoVehicles.map((v) => v.id);
  if (ids.length === 0) return;

  await prisma.parkingPayment.deleteMany({ where: { stay: { vehicleId: { in: ids } } } });
  await prisma.parkingStay.deleteMany({ where: { vehicleId: { in: ids } } });
  await deleteSubscriptionPaymentsForVehicleIds(ids);
  await prisma.garageSubscription.deleteMany({ where: { vehicleId: { in: ids } } });
  await prisma.garageVehicle.deleteMany({ where: { id: { in: ids } } });

  await prisma.garageCustomer.deleteMany({
    where: { email: { contains: "@seed-demo.garaje", mode: "insensitive" } },
  });
}

/** Lote de 30 mensualistas seed (placas USR0001–USR0030). */
const LISTA_USR_PREFIX = "USR";

async function cleanupListaUsuarios() {
  const vehs = await prisma.garageVehicle.findMany({
    where: { plate: { startsWith: LISTA_USR_PREFIX } },
    select: { id: true },
  });
  const ids = vehs.map((v) => v.id);
  if (ids.length === 0) return;

  await prisma.parkingPayment.deleteMany({ where: { stay: { vehicleId: { in: ids } } } });
  await prisma.parkingStay.deleteMany({ where: { vehicleId: { in: ids } } });
  await deleteSubscriptionPaymentsForVehicleIds(ids);
  await prisma.garageSubscription.deleteMany({ where: { vehicleId: { in: ids } } });
  await prisma.garageVehicle.deleteMany({ where: { id: { in: ids } } });

  await prisma.garageCustomer.deleteMany({
    where: { email: { contains: "@seed-lista.garaje", mode: "insensitive" } },
  });
}

/** Vehículos fijos del seed (CRM/EVE): borra estadías y suscripciones para poder re-ejecutar el seed sin duplicados. */
const SEED_CRM_PLATES = ["CRM1111", "CRM2222", "CRM3333", "EVE4444", "EVE5555"] as const;

async function cleanupSeedCrmVehicles() {
  const vehs = await prisma.garageVehicle.findMany({
    where: { plate: { in: [...SEED_CRM_PLATES] } },
    select: { id: true },
  });
  const ids = vehs.map((v) => v.id);
  if (ids.length === 0) return;

  await prisma.parkingPayment.deleteMany({ where: { stay: { vehicleId: { in: ids } } } });
  await prisma.parkingStay.deleteMany({ where: { vehicleId: { in: ids } } });
  await deleteSubscriptionPaymentsForVehicleIds(ids);
  await prisma.garageSubscription.deleteMany({ where: { vehicleId: { in: ids } } });
}

async function main() {
  const now = new Date();
  const days = (n: number) => new Date(now.getTime() + n * 24 * 60 * 60 * 1000);
  const daysAgo = (n: number) => new Date(now.getTime() - n * 24 * 60 * 60 * 1000);
  const hoursAgo = (n: number) => new Date(now.getTime() - n * 60 * 60 * 1000);
  const minutesAgo = (n: number) => new Date(now.getTime() - n * 60 * 1000);

  await cleanupDemoByPrefix();
  await cleanupListaUsuarios();
  await cleanupSeedCrmVehicles();

  const ratePlan = await prisma.ratePlan.upsert({
    where: { code: "DEFAULT" },
    create: {
      code: "DEFAULT",
      name: "Tarifa estándar",
      currency: "USD",
      isActive: true,
    },
    update: {
      name: "Tarifa estándar",
      currency: "USD",
      isActive: true,
    },
    select: { id: true },
  });

  const ensureRule = async (params: {
    kind: "DAY_FLAT" | "WEEK_PASS" | "MONTH_PASS";
    vehicleSize: "SMALL" | "MEDIUM" | "LARGE";
    /** Precio en USD (ej. 2, 12.5). */
    priceUsd: number;
  }) => {
    const existing = await prisma.rateRule.findFirst({
      where: { ratePlanId: ratePlan.id, kind: params.kind, vehicleSize: params.vehicleSize },
      orderBy: { id: "desc" },
      select: { id: true },
    });

    if (existing) {
      await prisma.rateRule.update({
        where: { id: existing.id },
        data: {
          isActive: true,
          priority: 0,
          priceUsd: params.priceUsd,
          vehicleSize: params.vehicleSize,
        },
      });
      return;
    }

    await prisma.rateRule.create({
      data: {
        ratePlanId: ratePlan.id,
        kind: params.kind,
        vehicleSize: params.vehicleSize,
        isActive: true,
        priority: 0,
        priceUsd: params.priceUsd,
      },
    });
  };

  await ensureRule({ kind: "DAY_FLAT", vehicleSize: "SMALL", priceUsd: 2 });
  await ensureRule({ kind: "DAY_FLAT", vehicleSize: "MEDIUM", priceUsd: 2 });
  await ensureRule({ kind: "DAY_FLAT", vehicleSize: "LARGE", priceUsd: 3 });

  await ensureRule({ kind: "WEEK_PASS", vehicleSize: "SMALL", priceUsd: 12 });
  await ensureRule({ kind: "WEEK_PASS", vehicleSize: "MEDIUM", priceUsd: 12 });
  await ensureRule({ kind: "WEEK_PASS", vehicleSize: "LARGE", priceUsd: 20 });

  await ensureRule({ kind: "MONTH_PASS", vehicleSize: "SMALL", priceUsd: 20 });
  await ensureRule({ kind: "MONTH_PASS", vehicleSize: "MEDIUM", priceUsd: 30 });
  await ensureRule({ kind: "MONTH_PASS", vehicleSize: "LARGE", priceUsd: 35 });

  const site = await prisma.garageSite.upsert({
    where: { name: "Sede Única" },
    create: { name: "Sede Única", isActive: true },
    update: { isActive: true },
    select: { id: true },
  });

  // Spots para ocupación
  for (let i = 1; i <= 18; i++) {
    const code = `P${String(i).padStart(2, "0")}`;
    await prisma.parkingSpot.upsert({
      where: { siteId_code: { siteId: site.id, code } },
      create: { siteId: site.id, code, isActive: true },
      update: { isActive: true },
    });
  }

  // Convenios (para probar selector y descuentos)
  const convenioPct = await prisma.partnerAgreement.upsert({
    where: { code: "ALIADO10" },
    create: { code: "ALIADO10", name: "Aliado 10%", description: "10% descuento", isActive: true },
    update: { name: "Aliado 10%", description: "10% descuento", isActive: true },
    select: { id: true },
  });
  await prisma.agreementRule.create({
    data: {
      agreementId: convenioPct.id,
      benefitType: "PERCENT_DISCOUNT",
      value: 10,
      maxDiscountUsd: 5,
      isActive: true,
      priority: 0,
    },
  });

  const convenioFix = await prisma.partnerAgreement.upsert({
    where: { code: "DESC2" },
    create: { code: "DESC2", name: "Descuento $2", description: "Descuento fijo", isActive: true },
    update: { name: "Descuento $2", description: "Descuento fijo", isActive: true },
    select: { id: true },
  });
  await prisma.agreementRule.create({
    data: {
      agreementId: convenioFix.id,
      benefitType: "FIXED_DISCOUNT",
      value: 2,
      maxDiscountUsd: null,
      isActive: true,
      priority: 0,
    },
  });

  await prisma.partnerAgreement.upsert({
    where: { code: "INACTIVO" },
    create: { code: "INACTIVO", name: "Convenio inactivo", description: "No aplica", isActive: false },
    update: { isActive: false },
  });

  // Clientes / vehículos (mensualistas + eventuales)
  const customerA = await prisma.garageCustomer.upsert({
    where: { id: 1 },
    create: { fullName: "Juan Pérez", phone: "0999999999", email: "juan@example.com" },
    update: { fullName: "Juan Pérez", phone: "0999999999", email: "juan@example.com" },
  });
  const customerB = await prisma.garageCustomer.upsert({
    where: { id: 2 },
    create: { fullName: "María López", phone: "0988888888", email: "maria@example.com" },
    update: { fullName: "María López", phone: "0988888888", email: "maria@example.com" },
  });
  const customerC = await prisma.garageCustomer.upsert({
    where: { id: 3 },
    create: { fullName: "Carlos Ruiz", phone: "0977777777", email: null },
    update: { fullName: "Carlos Ruiz", phone: "0977777777", email: null },
  });

  const vehicles = [
    { plate: "CRM1111", size: "SMALL" as const, customerId: customerA.id, brand: "Chevrolet", model: "Sail", color: "Blanco" },
    { plate: "CRM2222", size: "MEDIUM" as const, customerId: customerB.id, brand: "Kia", model: "Rio", color: "Gris" },
    { plate: "CRM3333", size: "LARGE" as const, customerId: customerC.id, brand: "Toyota", model: "Fortuner", color: "Negro" },
    // Vehículo sin cliente (caso “solo placa”)
    { plate: "EVE4444", size: "MEDIUM" as const, customerId: null, brand: null, model: null, color: null },
    { plate: "EVE5555", size: "SMALL" as const, customerId: null, brand: null, model: null, color: null },
  ];

  for (const v of vehicles) {
    await prisma.garageVehicle.upsert({
      where: { plate: v.plate },
      create: { plate: v.plate, size: v.size, customerId: v.customerId, brand: v.brand, model: v.model, color: v.color },
      update: { size: v.size, customerId: v.customerId, brand: v.brand, model: v.model, color: v.color },
    });
  }

  const v1 = await prisma.garageVehicle.findUniqueOrThrow({ where: { plate: "CRM1111" } });
  const v2 = await prisma.garageVehicle.findUniqueOrThrow({ where: { plate: "CRM2222" } });
  const v3 = await prisma.garageVehicle.findUniqueOrThrow({ where: { plate: "CRM3333" } });
  const ve4 = await prisma.garageVehicle.findUniqueOrThrow({ where: { plate: "EVE4444" } });
  const ve5 = await prisma.garageVehicle.findUniqueOrThrow({ where: { plate: "EVE5555" } });

  // Suscripciones: activa, por vencer, expirada (+ pagos inventados para pruebas de historial)
  const subCrm1 = await prisma.garageSubscription.create({
    data: {
      ratePlanId: ratePlan.id,
      vehicleId: v1.id,
      customerId: v1.customerId,
      status: "ACTIVE",
      startsAt: days(-10),
      endsAt: days(14),
      cutoffAt: days(14),
    },
  });
  const subCrm2 = await prisma.garageSubscription.create({
    data: {
      ratePlanId: ratePlan.id,
      vehicleId: v2.id,
      customerId: v2.customerId,
      status: "ACTIVE",
      startsAt: days(-20),
      endsAt: days(2), // por vencer
      cutoffAt: days(2),
    },
  });
  const subCrm3 = await prisma.garageSubscription.create({
    data: {
      ratePlanId: ratePlan.id,
      vehicleId: v3.id,
      customerId: v3.customerId,
      status: "EXPIRED",
      startsAt: days(-60),
      endsAt: days(-30),
      cutoffAt: days(-30),
    },
  });

  await createSubscriptionPaymentSafe({
    vehicleId: v1.id,
    subscriptionId: subCrm1.id,
    period: "2026-02",
    amountUsd: 20,
    currency: "USD",
    method: "CASH",
    reference: "CRM1111-FEB",
    operatorUserId: "seed",
    createdAt: daysAgo(18),
  });
  await createSubscriptionPaymentSafe({
    vehicleId: v1.id,
    subscriptionId: subCrm1.id,
    period: "2026-03",
    amountUsd: 20,
    currency: "USD",
    method: "TRANSFER",
    reference: "TRX-CRM1111-03",
    operatorUserId: "seed",
    createdAt: daysAgo(4),
  });
  await createSubscriptionPaymentSafe({
    vehicleId: v2.id,
    subscriptionId: subCrm2.id,
    period: "2026-02",
    amountUsd: 30,
    currency: "USD",
    method: "TRANSFER",
    reference: "CRM2222-FEB",
    operatorUserId: "seed",
    createdAt: daysAgo(22),
  });
  await createSubscriptionPaymentSafe({
    vehicleId: v3.id,
    subscriptionId: subCrm3.id,
    period: "2025-11",
    amountUsd: 35,
    currency: "USD",
    method: "CARD",
    reference: "CRM3333-NOV",
    operatorUserId: "seed",
    createdAt: daysAgo(75),
  });
  await createSubscriptionPaymentSafe({
    vehicleId: v3.id,
    subscriptionId: subCrm3.id,
    period: "2025-12",
    amountUsd: 35,
    currency: "USD",
    method: "CASH",
    reference: null,
    operatorUserId: "seed",
    createdAt: daysAgo(45),
  });

  // Estadías abiertas (OPEN): mensualista y no mensualista
  await prisma.parkingStay.create({
    data: {
      siteId: site.id,
      vehicleId: v1.id,
      ratePlanId: ratePlan.id,
      status: "OPEN",
      enteredAt: minutesAgo(55),
      ticketId: "TKTCRM1111",
      ticketQrToken: "QRCRM1111TOKEN",
      appliedSubscriptionId: null,
      entryObservation: "Rayón leve en puerta derecha",
    },
  });
  await prisma.parkingStay.create({
    data: {
      siteId: site.id,
      vehicleId: ve4.id,
      ratePlanId: ratePlan.id,
      status: "OPEN",
      enteredAt: hoursAgo(3),
      ticketId: "TKTEVE4444",
      ticketQrToken: "QREVE4444TOKEN",
      appliedSubscriptionId: null,
      entryObservation: "Sin espejo izquierdo",
    },
  });

  // Estadías cerradas (CLOSED) con pagos varios
  const closed1 = await prisma.parkingStay.create({
    data: {
      siteId: site.id,
      vehicleId: ve5.id,
      ratePlanId: ratePlan.id,
      status: "CLOSED",
      enteredAt: hoursAgo(6),
      exitedAt: hoursAgo(4),
      ticketId: "TKTEVE5555A",
      ticketQrToken: "QREVE5555ATOKEN",
      chargedUsd: 2,
      chargedCurrency: "USD",
      appliedRuleKind: "DAY_FLAT",
      pricingNotes: "Seed: cobro diario.",
      entryObservation: null,
    },
    select: { id: true },
  });
  await prisma.parkingPayment.create({
    data: {
      stayId: closed1.id,
      method: "CASH",
      amountUsd: 2,
      currency: "USD",
      reference: null,
      operatorUserId: "seed",
    },
  });

  const closed2 = await prisma.parkingStay.create({
    data: {
      siteId: site.id,
      vehicleId: ve4.id,
      ratePlanId: ratePlan.id,
      status: "CLOSED",
      enteredAt: hoursAgo(30),
      exitedAt: hoursAgo(28),
      ticketId: "TKTEVE4444B",
      ticketQrToken: "QREVE4444BTOKEN",
      chargedUsd: 2,
      chargedCurrency: "USD",
      appliedRuleKind: "DAY_FLAT",
      appliedAgreementId: convenioPct.id,
      agreementDiscountUsd: 0.2,
      pricingNotes: "Seed: convenio 10%.",
      entryObservation: "Parachoques con rozón",
    },
    select: { id: true },
  });
  await prisma.parkingPayment.create({
    data: {
      stayId: closed2.id,
      method: "TRANSFER",
      amountUsd: 1.8,
      currency: "USD",
      reference: "TRX-SEED-001",
      operatorUserId: "seed",
    },
  });

  // --- Demostración: placas DEM… (hoy / ayer / semana / mes + mensualistas variados) ---
  const demoEmail = (slug: string) => `${slug}@seed-demo.garaje`;

  const dcHoy = await prisma.garageCustomer.create({
    data: { fullName: "Demo Salida Hoy", phone: "0900000001", email: demoEmail("salida-hoy") },
  });
  const dcAyer = await prisma.garageCustomer.create({
    data: { fullName: "Demo Salida Ayer", phone: "0900000002", email: demoEmail("salida-ayer") },
  });
  const dcSem = await prisma.garageCustomer.create({
    data: { fullName: "Demo Salida Semana", phone: "0900000003", email: demoEmail("salida-semana") },
  });
  const dcMes = await prisma.garageCustomer.create({
    data: { fullName: "Demo Salida Mes", phone: "0900000004", email: demoEmail("salida-mes") },
  });
  const dcOpen = await prisma.garageCustomer.create({
    data: { fullName: "Demo Estadía Abierta", phone: "0900000005", email: demoEmail("abierta") },
  });
  const dcMsAct = await prisma.garageCustomer.create({
    data: { fullName: "Demo Mensual Activo", phone: "0900000006", email: demoEmail("ms-activo") },
  });
  const dcMsVen = await prisma.garageCustomer.create({
    data: { fullName: "Demo Mensual Por Vencer", phone: "0900000007", email: demoEmail("ms-vencer") },
  });
  const dcMsExp = await prisma.garageCustomer.create({
    data: { fullName: "Demo Mensual Expirado", phone: "0900000008", email: demoEmail("ms-expirado") },
  });
  const dcMsCanc = await prisma.garageCustomer.create({
    data: { fullName: "Demo Mensual Cancelado", phone: "0900000009", email: demoEmail("ms-cancel") },
  });
  const dcMsPrep = await prisma.garageCustomer.create({
    data: { fullName: "Demo Prepago / Larga vigencia", phone: "0900000010", email: demoEmail("ms-prepago") },
  });

  const mkV = (plate: string, customerId: number, size: "SMALL" | "MEDIUM" | "LARGE" = "SMALL") =>
    prisma.garageVehicle.create({
      data: {
        plate,
        size,
        customerId,
        brand: "Demo",
        model: "Seed",
        color: "Gris",
      },
    });

  const vHoy = await mkV("DEM0001", dcHoy.id);
  const vAyer = await mkV("DEM0002", dcAyer.id);
  const vSem = await mkV("DEM0003", dcSem.id);
  const vMes = await mkV("DEM0004", dcMes.id);
  const vOpen = await mkV("DEM0005", dcOpen.id);
  const vMsAct = await mkV("DEM0006", dcMsAct.id);
  const vMsVen = await mkV("DEM0007", dcMsVen.id);
  const vMsExp = await mkV("DEM0008", dcMsExp.id);
  const vMsCanc = await mkV("DEM0009", dcMsCanc.id);
  const vMsPrep = await mkV("DEM0010", dcMsPrep.id, "MEDIUM");

  const exitToday = hoursAgo(1);
  const enterToday = hoursAgo(4);
  const exitYesterday = new Date(daysAgo(1).getTime() - 2 * 60 * 60 * 1000);
  const enterYesterday = new Date(daysAgo(1).getTime() - 8 * 60 * 60 * 1000);
  const exitWeek = new Date(daysAgo(7).getTime() + 3 * 60 * 60 * 1000);
  const enterWeek = new Date(daysAgo(7).getTime() - 2 * 60 * 60 * 1000);
  const exitMonth = new Date(daysAgo(30).getTime() + 5 * 60 * 60 * 1000);
  const enterMonth = new Date(daysAgo(30).getTime() - 4 * 60 * 60 * 1000);

  const closedDemo = async (params: {
    vehicleId: number;
    ticketSuffix: string;
    enteredAt: Date;
    exitedAt: Date;
    paymentAt: Date;
    amountUsd: number;
    method: "CASH" | "TRANSFER" | "CARD";
    reference?: string | null;
  }) => {
    const stay = await prisma.parkingStay.create({
      data: {
        siteId: site.id,
        vehicleId: params.vehicleId,
        ratePlanId: ratePlan.id,
        status: "CLOSED",
        enteredAt: params.enteredAt,
        exitedAt: params.exitedAt,
        ticketId: `TKT-${params.ticketSuffix}`,
        ticketQrToken: `QR-${params.ticketSuffix}`,
        chargedUsd: params.amountUsd,
        chargedCurrency: "USD",
        appliedRuleKind: "DAY_FLAT",
        pricingNotes: "Seed demo",
        entryObservation: null,
        createdAt: params.enteredAt,
      },
      select: { id: true },
    });
    await prisma.parkingPayment.create({
      data: {
        stayId: stay.id,
        method: params.method,
        amountUsd: params.amountUsd,
        currency: "USD",
        reference: params.reference ?? null,
        operatorUserId: "seed-demo",
        createdAt: params.paymentAt,
      },
    });
  };

  await closedDemo({
    vehicleId: vHoy.id,
    ticketSuffix: "DEM0001-HOY",
    enteredAt: enterToday,
    exitedAt: exitToday,
    paymentAt: exitToday,
    amountUsd: 2,
    method: "CASH",
  });
  await closedDemo({
    vehicleId: vAyer.id,
    ticketSuffix: "DEM0002-AYER",
    enteredAt: enterYesterday,
    exitedAt: exitYesterday,
    paymentAt: exitYesterday,
    amountUsd: 2,
    method: "TRANSFER",
    reference: "TRX-DEMO-AYER",
  });
  await closedDemo({
    vehicleId: vSem.id,
    ticketSuffix: "DEM0003-SEM",
    enteredAt: enterWeek,
    exitedAt: exitWeek,
    paymentAt: exitWeek,
    amountUsd: 3,
    method: "CARD",
  });

  await closedDemo({
    vehicleId: vMes.id,
    ticketSuffix: "DEM0004-MES",
    enteredAt: enterMonth,
    exitedAt: exitMonth,
    paymentAt: exitMonth,
    amountUsd: 2,
    method: "CASH",
  });

  await prisma.parkingStay.create({
    data: {
      siteId: site.id,
      vehicleId: vOpen.id,
      ratePlanId: ratePlan.id,
      status: "OPEN",
      enteredAt: hoursAgo(2),
      ticketId: "TKT-DEM0005-OPEN",
      ticketQrToken: "QR-DEM0005-OPEN",
      appliedSubscriptionId: null,
      entryObservation: "Demo: dentro ahora",
    },
  });

  const subAct = await prisma.garageSubscription.create({
    data: {
      ratePlanId: ratePlan.id,
      vehicleId: vMsAct.id,
      customerId: dcMsAct.id,
      status: "ACTIVE",
      startsAt: daysAgo(15),
      endsAt: days(20),
      cutoffAt: days(20),
    },
  });
  await prisma.parkingStay.create({
    data: {
      siteId: site.id,
      vehicleId: vMsAct.id,
      ratePlanId: ratePlan.id,
      status: "OPEN",
      enteredAt: minutesAgo(40),
      ticketId: "TKT-DEM0006-MS",
      ticketQrToken: "QR-DEM0006-MS",
      appliedSubscriptionId: subAct.id,
      chargedUsd: 0,
      entryObservation: "Mensualista activo",
    },
  });

  const subVen = await prisma.garageSubscription.create({
    data: {
      ratePlanId: ratePlan.id,
      vehicleId: vMsVen.id,
      customerId: dcMsVen.id,
      status: "ACTIVE",
      startsAt: daysAgo(25),
      endsAt: days(3),
      cutoffAt: days(3),
    },
  });
  await createSubscriptionPaymentSafe({
    vehicleId: vMsVen.id,
    subscriptionId: subVen.id,
    period: "2026-02",
    amountUsd: 30,
    currency: "USD",
    method: "CASH",
    reference: "DEM0007-FEB",
    operatorUserId: "seed-demo",
    createdAt: daysAgo(20),
  });

  const subExp = await prisma.garageSubscription.create({
    data: {
      ratePlanId: ratePlan.id,
      vehicleId: vMsExp.id,
      customerId: dcMsExp.id,
      status: "EXPIRED",
      startsAt: daysAgo(90),
      endsAt: daysAgo(14),
      cutoffAt: daysAgo(14),
    },
  });
  await createSubscriptionPaymentSafe({
    vehicleId: vMsExp.id,
    subscriptionId: subExp.id,
    period: "2025-11",
    amountUsd: 35,
    currency: "USD",
    method: "TRANSFER",
    reference: "DEM0008-ANT",
    operatorUserId: "seed-demo",
    createdAt: daysAgo(88),
  });

  const subCancDemo = await prisma.garageSubscription.create({
    data: {
      ratePlanId: ratePlan.id,
      vehicleId: vMsCanc.id,
      customerId: dcMsCanc.id,
      status: "CANCELLED",
      startsAt: daysAgo(100),
      endsAt: days(10),
      cutoffAt: days(10),
    },
  });
  await createSubscriptionPaymentSafe({
    vehicleId: vMsCanc.id,
    subscriptionId: subCancDemo.id,
    period: "2025-12",
    amountUsd: 30,
    currency: "USD",
    method: "CARD",
    reference: "DEM0009-LEGACY",
    operatorUserId: "seed-demo",
    createdAt: daysAgo(95),
  });

  const subPrep = await prisma.garageSubscription.create({
    data: {
      ratePlanId: ratePlan.id,
      vehicleId: vMsPrep.id,
      customerId: dcMsPrep.id,
      status: "ACTIVE",
      startsAt: daysAgo(5),
      endsAt: days(120),
      cutoffAt: days(90),
    },
  });

  await createSubscriptionPaymentSafe({
    vehicleId: vMsPrep.id,
    subscriptionId: subPrep.id,
    period: "2026-01",
    amountUsd: 30,
    currency: "USD",
    method: "CASH",
    reference: "MENSUAL_REGULAR",
    operatorUserId: "seed-demo",
    createdAt: daysAgo(60),
  });
  await createSubscriptionPaymentSafe({
    vehicleId: vMsPrep.id,
    subscriptionId: subPrep.id,
    period: "2026-03",
    amountUsd: 90,
    currency: "USD",
    method: "TRANSFER",
    reference: "PREPAGO_TRIMESTRE",
    operatorUserId: "seed-demo",
    createdAt: daysAgo(5),
  });

  await createSubscriptionPaymentSafe({
    vehicleId: vMsAct.id,
    subscriptionId: subAct.id,
    period: "2026-03",
    amountUsd: 30,
    currency: "USD",
    method: "CASH",
    reference: null,
    operatorUserId: "seed-demo",
    createdAt: daysAgo(14),
  });

  // Cobro de estadía (salida) para DEM0010: historial mezcla parking + suscripción
  const stayPrepParking = await prisma.parkingStay.create({
    data: {
      siteId: site.id,
      vehicleId: vMsPrep.id,
      ratePlanId: ratePlan.id,
      status: "CLOSED",
      enteredAt: daysAgo(18),
      exitedAt: new Date(daysAgo(18).getTime() + 4 * 60 * 60 * 1000),
      ticketId: "TKT-DEM0010-PARK",
      ticketQrToken: "QR-DEM0010-PARK",
      chargedUsd: 2,
      chargedCurrency: "USD",
      appliedRuleKind: "DAY_FLAT",
      pricingNotes: "Seed: visita eventual antes del prepago.",
      entryObservation: null,
    },
    select: { id: true },
  });
  await prisma.parkingPayment.create({
    data: {
      stayId: stayPrepParking.id,
      method: "CASH",
      amountUsd: 2,
      currency: "USD",
      reference: "PARK-DEM0010",
      operatorUserId: "seed-demo",
      createdAt: daysAgo(18),
    },
  });

  // Pagos de suscripción extra en placas DEM con solo estadía (salida) para enriquecer historial
  const demoSubsForPayments: Array<{
    vehicleId: number;
    sub: { id: number };
    label: string;
  }> = [
    { vehicleId: vHoy.id, sub: await prisma.garageSubscription.create({
      data: {
        ratePlanId: ratePlan.id,
        vehicleId: vHoy.id,
        customerId: dcHoy.id,
        status: "ACTIVE",
        startsAt: daysAgo(40),
        endsAt: days(25),
        cutoffAt: days(20),
      },
    }), label: "DEM0001" },
    { vehicleId: vAyer.id, sub: await prisma.garageSubscription.create({
      data: {
        ratePlanId: ratePlan.id,
        vehicleId: vAyer.id,
        customerId: dcAyer.id,
        status: "ACTIVE",
        startsAt: daysAgo(35),
        endsAt: days(22),
        cutoffAt: days(18),
      },
    }), label: "DEM0002" },
    { vehicleId: vSem.id, sub: await prisma.garageSubscription.create({
      data: {
        ratePlanId: ratePlan.id,
        vehicleId: vSem.id,
        customerId: dcSem.id,
        status: "ACTIVE",
        startsAt: daysAgo(30),
        endsAt: days(15),
        cutoffAt: days(12),
      },
    }), label: "DEM0003" },
    { vehicleId: vMes.id, sub: await prisma.garageSubscription.create({
      data: {
        ratePlanId: ratePlan.id,
        vehicleId: vMes.id,
        customerId: dcMes.id,
        status: "ACTIVE",
        startsAt: daysAgo(45),
        endsAt: days(10),
        cutoffAt: days(8),
      },
    }), label: "DEM0004" },
  ];

  for (const row of demoSubsForPayments) {
    await createSubscriptionPaymentSafe({
      vehicleId: row.vehicleId,
      subscriptionId: row.sub.id,
      period: "2026-02",
      amountUsd: 25,
      currency: "USD",
      method: "TRANSFER",
      reference: `SUB-${row.label}`,
      operatorUserId: "seed-demo",
      createdAt: daysAgo(25),
    });
  }

  // --- 30 mensualistas (USR0001–USR0030): todos con al menos un pago de suscripción para pruebas ---
  const LISTA_TOTAL = 30;
  const LISTA_CON_PAGOS_HASTA = 30;
  const sizesRot: Array<"SMALL" | "MEDIUM" | "LARGE"> = ["SMALL", "MEDIUM", "LARGE"];

  for (let i = 1; i <= LISTA_TOTAL; i++) {
    const plate = `${LISTA_USR_PREFIX}${String(i).padStart(4, "0")}`;
    const cust = await prisma.garageCustomer.create({
      data: {
        fullName: `Usuario Lista ${i}`,
        phone: `09${String(i).padStart(8, "0")}`,
        email: `lista-${i}@seed-lista.garaje`,
      },
    });
    const veh = await prisma.garageVehicle.create({
      data: {
        plate,
        size: sizesRot[i % 3],
        customerId: cust.id,
        brand: "Seed",
        model: `Lista ${i}`,
        color: ["Gris", "Blanco", "Negro"][i % 3],
      },
    });
    const sub = await prisma.garageSubscription.create({
      data: {
        ratePlanId: ratePlan.id,
        vehicleId: veh.id,
        customerId: cust.id,
        status: "ACTIVE",
        startsAt: daysAgo(5 + (i % 18)),
        endsAt: days(12 + (i % 25)),
        cutoffAt: days(10 + (i % 20)),
      },
    });

    if (i <= LISTA_CON_PAGOS_HASTA) {
      await createSubscriptionPaymentSafe({
        vehicleId: veh.id,
        subscriptionId: sub.id,
        period: "2026-02",
        amountUsd: 20 + (i % 12),
        currency: "USD",
        method: i % 2 === 0 ? "TRANSFER" : "CASH",
        reference: i % 3 === 0 ? `LISTA-${i}` : null,
        operatorUserId: "seed-lista",
        createdAt: daysAgo(8 + (i % 14)),
      });
      if (i % 4 === 0) {
        await createSubscriptionPaymentSafe({
          vehicleId: veh.id,
          subscriptionId: sub.id,
          period: "2026-03",
          amountUsd: 28,
          currency: "USD",
          method: "TRANSFER",
          reference: "RENOVACION",
          operatorUserId: "seed-lista",
          createdAt: daysAgo(2 + (i % 5)),
        });
      }
    }
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    await prisma.$disconnect();
    console.error(e);
    process.exit(1);
  });
