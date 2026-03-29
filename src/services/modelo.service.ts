"use server";

import { FuelType, Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

export type CarModelMasterTableRow = {
  id: string;
  brandName: string;
  model: string;
  displacementCc: number | null;
  engineCode: string | null;
  yearStart: number | null;
  yearEnd: number | null;
  viscosityCode: string;
  brakeFluidCode: string | null;
  sparkPlugReference: string | null;
  batteryGroupSize: string | null;
  oilFilterOemReference: string | null;
  fuelType: FuelType | null;
};

export async function listCarModelMastersTable(params: {
  page: number;
  pageSize: number;
  search?: string;
}): Promise<{ rows: CarModelMasterTableRow[]; total: number }> {
  const page = Math.max(1, params.page);
  const pageSize = Math.min(100, Math.max(1, params.pageSize));
  const skip = (page - 1) * pageSize;

  const where: Prisma.CarModelMasterWhereInput = {};
  const q = params.search?.trim();
  if (q) {
    where.OR = [
      { brand: { name: { contains: q, mode: "insensitive" } } },
      { model: { contains: q, mode: "insensitive" } },
      { engineCode: { contains: q, mode: "insensitive" } },
      { viscosityGrade: { code: { contains: q, mode: "insensitive" } } },
      { brakeFluidSpec: { code: { contains: q, mode: "insensitive" } } },
      { sparkPlugReference: { contains: q, mode: "insensitive" } },
      { batteryGroupSize: { contains: q, mode: "insensitive" } },
      { oilFilterOemReference: { contains: q, mode: "insensitive" } },
      { airFilterReference: { contains: q, mode: "insensitive" } },
      { cabinFilterReference: { contains: q, mode: "insensitive" } },
      { fuelFilterReference: { contains: q, mode: "insensitive" } },
      { technicalNotes: { contains: q, mode: "insensitive" } },
    ];
  }

  const [raw, total] = await Promise.all([
    prisma.carModelMaster.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: [{ brand: { name: "asc" } }, { model: "asc" }],
      select: {
        id: true,
        model: true,
        displacementCc: true,
        engineCode: true,
        yearStart: true,
        yearEnd: true,
        sparkPlugReference: true,
        batteryGroupSize: true,
        oilFilterOemReference: true,
        fuelType: true,
        brand: { select: { name: true } },
        viscosityGrade: { select: { code: true } },
        brakeFluidSpec: { select: { code: true } },
      },
    }),
    prisma.carModelMaster.count({ where }),
  ]);

  return {
    rows: raw.map((r) => ({
      id: r.id,
      brandName: r.brand.name,
      model: r.model,
      displacementCc: r.displacementCc,
      engineCode: r.engineCode,
      yearStart: r.yearStart,
      yearEnd: r.yearEnd,
      viscosityCode: r.viscosityGrade.code,
      brakeFluidCode: r.brakeFluidSpec?.code ?? null,
      sparkPlugReference: r.sparkPlugReference,
      batteryGroupSize: r.batteryGroupSize,
      oilFilterOemReference: r.oilFilterOemReference,
      fuelType: r.fuelType,
    })),
    total,
  };
}
