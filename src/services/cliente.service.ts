"use server";

import { revalidatePath } from "next/cache";
import { IdKind, Prisma } from "@prisma/client";

import { CUSTOMER_TYPE_OPTIONS } from "@/lib/cliente-contact-form";
import { normalizeIdDigits, validateIdDocument } from "@/lib/id-document";
import { prisma } from "@/lib/prisma";

function parseIdKind(value: string): IdKind | null {
  const v = value.trim();
  if (v === "Cedula") return IdKind.Cedula;
  if (v === "Ruc") return IdKind.Ruc;
  return null;
}

export type CustomerTableRow = {
  id: number;
  idKind: IdKind;
  idNumber: string;
  fullName: string;
  phone: string;
  email: string | null;
  customerType: string;
  city: string | null;
};

export type CustomerViewDetail = {
  id: number;
  idKind: IdKind;
  idNumber: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string | null;
  birthday: Date | null;
  customerType: string;
  address: string | null;
  city: string | null;
  createdAt: Date;
  vehicles: Array<{
    id: string;
    plate: string;
    alias: string | null;
    modelLabel: string;
    year: number | null;
    color: string | null;
  }>;
};

export async function getCustomerForView(id: string): Promise<CustomerViewDetail | null> {
  const n = Number.parseInt(id, 10);
  if (!Number.isFinite(n) || n < 1) return null;
  const c = await prisma.customer.findUnique({
    where: { id: n },
    select: {
      id: true,
      idKind: true,
      idNumber: true,
      firstName: true,
      lastName: true,
      phone: true,
      email: true,
      birthday: true,
      customerType: true,
      address: true,
      city: true,
      createdAt: true,
      vehicles: {
        orderBy: { plate: "asc" },
        select: {
          id: true,
          plate: true,
          alias: true,
          year: true,
          color: true,
          modelMaster: {
            select: {
              model: true,
              brand: { select: { name: true } },
            },
          },
        },
      },
    },
  });
  if (!c) return null;

  return {
    ...c,
    vehicles: c.vehicles.map((v) => ({
      id: v.id,
      plate: v.plate,
      alias: v.alias,
      year: v.year,
      color: v.color,
      modelLabel: `${v.modelMaster.brand.name} ${v.modelMaster.model}`.trim(),
    })),
  };
}

export async function listCustomersTable(params: {
  page: number;
  pageSize: number;
  search?: string;
  idKind?: IdKind | "ALL";
}): Promise<{ rows: CustomerTableRow[]; total: number }> {
  const page = Math.max(1, params.page);
  const pageSize = Math.min(100, Math.max(1, params.pageSize));
  const skip = (page - 1) * pageSize;

  const where: Prisma.CustomerWhereInput = {};
  const q = params.search?.trim();
  if (q) {
    where.OR = [
      { firstName: { contains: q, mode: "insensitive" } },
      { lastName: { contains: q, mode: "insensitive" } },
      { idNumber: { contains: q, mode: "insensitive" } },
      { phone: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      { city: { contains: q, mode: "insensitive" } },
    ];
  }
  if (params.idKind && params.idKind !== "ALL") {
    where.idKind = params.idKind;
  }

  const [raw, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
      select: {
        id: true,
        idKind: true,
        idNumber: true,
        firstName: true,
        lastName: true,
        phone: true,
        email: true,
        customerType: true,
        city: true,
      },
    }),
    prisma.customer.count({ where }),
  ]);

  const rows: CustomerTableRow[] = raw.map((c) => ({
    id: c.id,
    idKind: c.idKind,
    idNumber: c.idNumber,
    fullName: `${c.firstName} ${c.lastName}`.trim(),
    phone: c.phone,
    email: c.email,
    customerType: c.customerType,
    city: c.city,
  }));

  return { rows, total };
}

export async function createCustomer(formData: {
  idKind: string;
  idNumber: string;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  city?: string;
  address?: string;
}): Promise<{ ok: true; id: number } | { ok: false; error: string }> {
  const kind = parseIdKind(formData.idKind);
  if (!kind) {
    return { ok: false, error: "Tipo de documento inválido (cédula o RUC)." };
  }

  const idCheck = validateIdDocument(kind, formData.idNumber);
  if (!idCheck.ok) {
    return { ok: false, error: idCheck.error };
  }

  const firstName = formData.firstName.trim();
  const lastName = formData.lastName.trim();
  if (!firstName || !lastName) {
    return { ok: false, error: "Nombre y apellidos son obligatorios." };
  }

  const phoneDigits = normalizeIdDigits(formData.phone.trim());
  if (!phoneDigits) {
    return { ok: false, error: "Celular requerido." };
  }
  if (!/^09\d{8}$/.test(phoneDigits)) {
    return {
      ok: false,
      error: "El celular debe tener 10 dígitos y comenzar con 09.",
    };
  }

  const email = formData.email?.trim() ?? "";
  if (!email) {
    return { ok: false, error: "El correo es obligatorio." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Indica un correo electrónico válido." };
  }

  const city = formData.city?.trim() ?? "";
  if (!city) {
    return { ok: false, error: "La ciudad es obligatoria." };
  }

  const address = formData.address?.trim() ?? "";
  if (!address) {
    return { ok: false, error: "La dirección es obligatoria." };
  }

  try {
    const c = await prisma.customer.create({
      data: {
        idKind: kind,
        idNumber: idCheck.normalized,
        firstName,
        lastName,
        phone: phoneDigits,
        email,
        city,
        address,
      },
    });
    revalidatePath("/clientes");
    return { ok: true, id: c.id };
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      const target = (e.meta?.target as string[] | undefined)?.join(", ") ?? "";
      if (target.includes("idNumber")) {
        return { ok: false, error: "Ya existe un cliente con este documento." };
      }
      if (target.includes("phone")) {
        return { ok: false, error: "Ya existe un cliente con este teléfono." };
      }
      return { ok: false, error: "Dato duplicado (documento o teléfono)." };
    }
    return { ok: false, error: "No se pudo crear el cliente." };
  }
}

const CUSTOMER_TYPE_SET = new Set<string>(CUSTOMER_TYPE_OPTIONS.map((o) => o.value));

function parseBirthdayInput(raw: string | undefined): { ok: true; date: Date | null } | { ok: false; error: string } {
  const t = raw?.trim() ?? "";
  if (!t) return { ok: true, date: null };
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (!m) return { ok: false, error: "Fecha de nacimiento inválida." };
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (!Number.isFinite(y) || !Number.isFinite(mo) || !Number.isFinite(d)) {
    return { ok: false, error: "Fecha de nacimiento inválida." };
  }
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) {
    return { ok: false, error: "Fecha de nacimiento inválida." };
  }
  return { ok: true, date };
}

export async function updateCustomer(
  id: number,
  formData: {
    idKind: string;
    idNumber: string;
    firstName: string;
    lastName: string;
    phone: string;
    email?: string;
    city?: string;
    address?: string;
    customerType?: string;
    birthday?: string;
  },
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!Number.isFinite(id) || id < 1) {
    return { ok: false, error: "Cliente no válido." };
  }

  const row = await prisma.customer.findUnique({ where: { id } });
  if (!row) {
    return { ok: false, error: "Cliente no encontrado." };
  }

  const kind = parseIdKind(formData.idKind);
  if (!kind) {
    return { ok: false, error: "Tipo de documento inválido (cédula o RUC)." };
  }

  const idCheck = validateIdDocument(kind, formData.idNumber);
  if (!idCheck.ok) {
    return { ok: false, error: idCheck.error };
  }

  const firstName = formData.firstName.trim();
  const lastName = formData.lastName.trim();
  if (!firstName || !lastName) {
    return { ok: false, error: "Nombre y apellidos son obligatorios." };
  }

  const phoneDigits = normalizeIdDigits(formData.phone.trim());
  if (!phoneDigits) {
    return { ok: false, error: "Celular requerido." };
  }
  if (!/^09\d{8}$/.test(phoneDigits)) {
    return {
      ok: false,
      error: "El celular debe tener 10 dígitos y comenzar con 09.",
    };
  }

  const email = formData.email?.trim() ?? "";
  if (!email) {
    return { ok: false, error: "El correo es obligatorio." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Indica un correo electrónico válido." };
  }

  const city = formData.city?.trim() ?? "";
  if (!city) {
    return { ok: false, error: "La ciudad es obligatoria." };
  }

  const address = formData.address?.trim() ?? "";
  if (!address) {
    return { ok: false, error: "La dirección es obligatoria." };
  }

  const customerType = formData.customerType?.trim() || row.customerType;
  const typeAllowed =
    CUSTOMER_TYPE_SET.has(customerType) || customerType === row.customerType;
  if (!typeAllowed) {
    return { ok: false, error: "Tipo de cliente no válido." };
  }

  const birthParsed = parseBirthdayInput(formData.birthday);
  if (!birthParsed.ok) {
    return { ok: false, error: birthParsed.error };
  }

  const dupDoc = await prisma.customer.findFirst({
    where: { idNumber: idCheck.normalized, NOT: { id } },
  });
  if (dupDoc) {
    return { ok: false, error: "Ya existe otro cliente con este documento." };
  }

  const dupPhone = await prisma.customer.findFirst({
    where: { phone: phoneDigits, NOT: { id } },
  });
  if (dupPhone) {
    return { ok: false, error: "Ya existe otro cliente con este celular." };
  }

  try {
    await prisma.customer.update({
      where: { id },
      data: {
        idKind: kind,
        idNumber: idCheck.normalized,
        firstName,
        lastName,
        phone: phoneDigits,
        email,
        city,
        address,
        customerType,
        birthday: birthParsed.date,
      },
    });
    revalidatePath("/clientes");
    revalidatePath(`/clientes/${id}`);
    revalidatePath(`/clientes/${id}/editar`);
    return { ok: true };
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      const target = (e.meta?.target as string[] | undefined)?.join(", ") ?? "";
      if (target.includes("idNumber")) {
        return { ok: false, error: "Ya existe otro cliente con este documento." };
      }
      if (target.includes("phone")) {
        return { ok: false, error: "Ya existe otro cliente con este celular." };
      }
      return { ok: false, error: "Dato duplicado (documento o teléfono)." };
    }
    return { ok: false, error: "No se pudo actualizar el cliente." };
  }
}

export async function deleteCustomerById(
  id: number,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!Number.isFinite(id) || id < 1) {
    return { ok: false, error: "Cliente no válido." };
  }
  try {
    await prisma.customer.delete({ where: { id } });
    return { ok: true };
  } catch {
    return { ok: false, error: "No se pudo eliminar el cliente." };
  }
}
