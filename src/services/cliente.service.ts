"use server";

import { IdKind, Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

export type CustomerTableRow = {
  id: number;
  idKind: IdKind;
  idNumber: string;
  fullName: string;
  phone: string;
  email: string | null;
  customerType: string;
};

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
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      select: {
        id: true,
        idKind: true,
        idNumber: true,
        firstName: true,
        lastName: true,
        phone: true,
        email: true,
        customerType: true,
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
  }));

  return { rows, total };
}
