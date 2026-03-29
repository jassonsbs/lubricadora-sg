"use server";

import { revalidatePath } from "next/cache";
import { FilterRole, IdKind, Prisma } from "@prisma/client";

import {
  getFilterAlternativesForVehicleByFilterRole,
  getOilFilterAlternativesForVehicle,
} from "@/lib/filter-crossover";
import { yearRangeLabel } from "@/lib/car-model-years";
import { validateIdDocument } from "@/lib/id-document";
import { normalizePlate } from "@/lib/plate";
import { prisma } from "@/lib/prisma";

function parseIdKind(value: string): IdKind | null {
  if (value === "Cedula") return IdKind.Cedula;
  if (value === "Ruc") return IdKind.Ruc;
  return null;
}

export async function searchVehicleByPlate(plate: string) {
  const normalized = normalizePlate(plate);
  if (!normalized) return { found: false as const, plate: normalized };

  const vehicle = await prisma.vehicle.findUnique({
    where: { plate: normalized },
    include: {
      customer: true,
      modelMaster: {
        include: {
          brand: true,
          viscosityGrade: true,
          brakeFluidSpec: true,
        },
      },
    },
  });

  if (!vehicle) return { found: false as const, plate: normalized };

  return {
    found: true as const,
    vehicle: {
      id: vehicle.id,
      plate: vehicle.plate,
      year: vehicle.year,
      color: vehicle.color,
      currentMileage: vehicle.currentMileage,
      avgDailyKm:
        vehicle.avgDailyKm != null ? Number(vehicle.avgDailyKm.toString()) : null,
      chassisNumber: vehicle.chassisNumber,
      alias: vehicle.alias,
      lastServiceDate: vehicle.lastServiceDate?.toISOString() ?? null,
      isTaxi: vehicle.isTaxi,
      customer: {
        idKind: vehicle.customer.idKind,
        idNumber: vehicle.customer.idNumber,
        firstName: vehicle.customer.firstName,
        lastName: vehicle.customer.lastName,
        phone: vehicle.customer.phone,
        customerType: vehicle.customer.customerType,
      },
      modelMaster: {
        brandName: vehicle.modelMaster.brand.name,
        model: vehicle.modelMaster.model,
        engineCode: vehicle.modelMaster.engineCode,
        displacementCc: vehicle.modelMaster.displacementCc,
        oilFilterOemReference: vehicle.modelMaster.oilFilterOemReference,
        airFilterReference: vehicle.modelMaster.airFilterReference,
        cabinFilterReference: vehicle.modelMaster.cabinFilterReference,
        fuelFilterReference: vehicle.modelMaster.fuelFilterReference,
        oilCapacityQuarts: vehicle.modelMaster.oilCapacityQuarts,
        viscosityCode: vehicle.modelMaster.viscosityGrade.code,
        coolantType: vehicle.modelMaster.coolantType,
        brakeFluidCode: vehicle.modelMaster.brakeFluidSpec?.code ?? null,
        sparkPlugReference: vehicle.modelMaster.sparkPlugReference,
        batteryGroupSize: vehicle.modelMaster.batteryGroupSize,
        transmissionFluidType: vehicle.modelMaster.transmissionFluidType,
        differentialFluidType: vehicle.modelMaster.differentialFluidType,
        yearStart: vehicle.modelMaster.yearStart,
        yearEnd: vehicle.modelMaster.yearEnd,
        yearRangeLabel: yearRangeLabel(
          vehicle.modelMaster.yearStart,
          vehicle.modelMaster.yearEnd,
        ),
        fuelType: vehicle.modelMaster.fuelType,
        technicalNotes: vehicle.modelMaster.technicalNotes,
      },
    },
  };
}

export async function getWorkshopStats() {
  const [wash, oilChange] = await Promise.all([
    prisma.serviceOrder.count({
      where: { status: "InProgress", kind: "Wash" },
    }),
    prisma.serviceOrder.count({
      where: { status: "InProgress", kind: "OilChange" },
    }),
  ]);
  return { washInProgress: wash, oilChangeInProgress: oilChange };
}

export async function listCarModels() {
  const rows = await prisma.carModelMaster.findMany({
    orderBy: [{ brand: { name: "asc" } }, { model: "asc" }],
    select: {
      id: true,
      model: true,
      engineCode: true,
      displacementCc: true,
      yearStart: true,
      yearEnd: true,
      brand: { select: { name: true } },
    },
  });
  return rows.map((r) => {
    const years = yearRangeLabel(r.yearStart, r.yearEnd);
    return {
      id: r.id,
      label: [
        r.brand.name,
        r.model,
        r.displacementCc != null ? `${r.displacementCc} cc` : null,
        r.engineCode,
        years !== "—" ? years : null,
      ]
        .filter(Boolean)
        .join(" · "),
    };
  });
}

export async function registerCustomerAndVehicle(formData: {
  idKind: string;
  idNumber: string;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  plate: string;
  modelMasterId: string;
  year?: number;
  color?: string;
  currentMileage?: number;
  avgDailyKm?: number;
  chassisNumber?: string;
  alias?: string;
  /** ISO date string yyyy-mm-dd */
  lastServiceDate?: string;
  isTaxi?: boolean;
}) {
  const plate = normalizePlate(formData.plate);
  if (!plate) return { ok: false as const, error: "Placa inválida." };

  const existingVehicle = await prisma.vehicle.findUnique({ where: { plate } });
  if (existingVehicle) {
    return { ok: false as const, error: "Ya existe un vehículo con esta placa." };
  }

  const phone = formData.phone.trim();
  if (!phone) return { ok: false as const, error: "Teléfono requerido." };

  const kind = parseIdKind(formData.idKind);
  if (!kind) {
    return { ok: false as const, error: "Tipo de documento inválido (cédula o RUC)." };
  }

  const idCheck = validateIdDocument(kind, formData.idNumber);
  if (!idCheck.ok) {
    return { ok: false as const, error: idCheck.error };
  }
  const idNumber = idCheck.normalized;

  const firstName = formData.firstName.trim();
  const lastName = formData.lastName.trim();
  if (!firstName || !lastName) {
    return { ok: false as const, error: "Nombres y apellidos son obligatorios." };
  }

  let customer = await prisma.customer.findUnique({ where: { phone } });

  if (!customer) {
    const byIdNumber = await prisma.customer.findUnique({ where: { idNumber } });
    if (byIdNumber) {
      return {
        ok: false as const,
        error: "Este documento ya está registrado con otro teléfono.",
      };
    }
    customer = await prisma.customer.create({
      data: {
        idKind: kind,
        idNumber,
        firstName,
        lastName,
        phone,
        email: formData.email?.trim() || null,
      },
    });
  } else {
    if (customer.idNumber !== idNumber || customer.idKind !== kind) {
      return {
        ok: false as const,
        error: "Este teléfono ya está asociado a otro documento de identidad.",
      };
    }
    if (firstName !== customer.firstName || lastName !== customer.lastName) {
      customer = await prisma.customer.update({
        where: { id: customer.id },
        data: { firstName, lastName },
      });
    }
  }

  const lastVisit = formData.lastServiceDate?.trim();
  const mileage =
    formData.currentMileage != null && Number.isFinite(formData.currentMileage)
      ? Math.round(formData.currentMileage)
      : null;
  const avgKm =
    formData.avgDailyKm != null && Number.isFinite(formData.avgDailyKm)
      ? new Prisma.Decimal(formData.avgDailyKm)
      : null;

  await prisma.vehicle.create({
    data: {
      plate,
      customerId: customer.id,
      modelMasterId: formData.modelMasterId,
      year: formData.year ?? null,
      color: formData.color?.trim() || null,
      currentMileage: mileage,
      avgDailyKm: avgKm,
      chassisNumber: formData.chassisNumber?.trim() || null,
      alias: formData.alias?.trim() || null,
      lastServiceDate: lastVisit ? new Date(lastVisit) : null,
      isTaxi: formData.isTaxi ?? false,
    },
  });

  revalidatePath("/taller");
  return { ok: true as const };
}

export async function fetchFilterAlternatives(vehicleId: string) {
  return getOilFilterAlternativesForVehicle(vehicleId);
}

export async function fetchFilterAlternativesByFilterRole(
  vehicleId: string,
  filterRole: FilterRole,
) {
  return getFilterAlternativesForVehicleByFilterRole(vehicleId, filterRole);
}
