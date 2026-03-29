"use server";

import { FuelType, IdKind, Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

export type VehicleTableRow = {
  id: string;
  plate: string;
  year: number | null;
  color: string | null;
  currentMileage: number | null;
  isTaxi: boolean;
  alias: string | null;
  customerId: number;
  customerName: string;
  modelLabel: string;
};

export type VehicleViewDetail = {
  id: string;
  plate: string;
  year: number | null;
  color: string | null;
  alias: string | null;
  currentMileage: number | null;
  avgDailyKm: number | null;
  chassisNumber: string | null;
  isTaxi: boolean;
  lastServiceDate: Date | null;
  createdAt: Date;
  customer: {
    id: number;
    firstName: string;
    lastName: string;
    phone: string;
    idNumber: string;
    idKind: IdKind;
  };
  modelMaster: {
    id: string;
    brandName: string;
    model: string;
    engineCode: string | null;
    displacementCc: number | null;
    yearStart: number | null;
    yearEnd: number | null;
    oilCapacityQuarts: number;
    oilFilterOemReference: string | null;
    viscosityCode: string;
    brakeFluidCode: string | null;
    sparkPlugReference: string | null;
    batteryGroupSize: string | null;
    coolantType: string | null;
    transmissionFluidType: string | null;
    differentialFluidType: string | null;
    fuelType: FuelType | null;
    technicalNotes: string | null;
  };
};

export async function listVehiclesTable(params: {
  page: number;
  pageSize: number;
  search?: string;
}): Promise<{ rows: VehicleTableRow[]; total: number }> {
  const page = Math.max(1, params.page);
  const pageSize = Math.min(100, Math.max(1, params.pageSize));
  const skip = (page - 1) * pageSize;

  const where: Prisma.VehicleWhereInput = {};
  const q = params.search?.trim();
  if (q) {
    where.OR = [
      { plate: { contains: q, mode: "insensitive" } },
      { alias: { contains: q, mode: "insensitive" } },
      { customer: { firstName: { contains: q, mode: "insensitive" } } },
      { customer: { lastName: { contains: q, mode: "insensitive" } } },
      { modelMaster: { brand: { name: { contains: q, mode: "insensitive" } } } },
      { modelMaster: { model: { contains: q, mode: "insensitive" } } },
    ];
  }

  const [raw, total] = await Promise.all([
    prisma.vehicle.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { plate: "asc" },
      select: {
        id: true,
        plate: true,
        year: true,
        color: true,
        currentMileage: true,
        isTaxi: true,
        alias: true,
        customerId: true,
        customer: { select: { firstName: true, lastName: true } },
        modelMaster: { select: { model: true, brand: { select: { name: true } } } },
      },
    }),
    prisma.vehicle.count({ where }),
  ]);

  const rows: VehicleTableRow[] = raw.map((v) => ({
    id: v.id,
    plate: v.plate,
    year: v.year,
    color: v.color,
    currentMileage: v.currentMileage,
    isTaxi: v.isTaxi,
    alias: v.alias,
    customerId: v.customerId,
    customerName: `${v.customer.firstName} ${v.customer.lastName}`.trim(),
    modelLabel: `${v.modelMaster.brand.name} ${v.modelMaster.model}`.trim(),
  }));

  return { rows, total };
}

export async function getVehicleForView(id: string): Promise<VehicleViewDetail | null> {
  if (!id || typeof id !== "string") return null;
  const v = await prisma.vehicle.findUnique({
    where: { id },
    select: {
      id: true,
      plate: true,
      year: true,
      color: true,
      alias: true,
      currentMileage: true,
      avgDailyKm: true,
      chassisNumber: true,
      isTaxi: true,
      lastServiceDate: true,
      createdAt: true,
      customer: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          phone: true,
          idNumber: true,
          idKind: true,
        },
      },
      modelMaster: {
        select: {
          id: true,
          model: true,
          engineCode: true,
          displacementCc: true,
          yearStart: true,
          yearEnd: true,
          oilCapacityQuarts: true,
          oilFilterOemReference: true,
          coolantType: true,
          transmissionFluidType: true,
          differentialFluidType: true,
          fuelType: true,
          technicalNotes: true,
          sparkPlugReference: true,
          batteryGroupSize: true,
          brand: { select: { name: true } },
          viscosityGrade: { select: { code: true } },
          brakeFluidSpec: { select: { code: true } },
        },
      },
    },
  });
  if (!v) return null;

  const mm = v.modelMaster;

  return {
    id: v.id,
    plate: v.plate,
    year: v.year,
    color: v.color,
    alias: v.alias,
    currentMileage: v.currentMileage,
    avgDailyKm: v.avgDailyKm != null ? Number(v.avgDailyKm.toString()) : null,
    chassisNumber: v.chassisNumber,
    isTaxi: v.isTaxi,
    lastServiceDate: v.lastServiceDate,
    createdAt: v.createdAt,
    customer: v.customer,
    modelMaster: {
      id: mm.id,
      brandName: mm.brand.name,
      model: mm.model,
      engineCode: mm.engineCode,
      displacementCc: mm.displacementCc,
      yearStart: mm.yearStart,
      yearEnd: mm.yearEnd,
      oilCapacityQuarts: mm.oilCapacityQuarts,
      oilFilterOemReference: mm.oilFilterOemReference,
      viscosityCode: mm.viscosityGrade.code,
      brakeFluidCode: mm.brakeFluidSpec?.code ?? null,
      sparkPlugReference: mm.sparkPlugReference,
      batteryGroupSize: mm.batteryGroupSize,
      coolantType: mm.coolantType,
      transmissionFluidType: mm.transmissionFluidType,
      differentialFluidType: mm.differentialFluidType,
      fuelType: mm.fuelType,
      technicalNotes: mm.technicalNotes,
    },
  };
}
