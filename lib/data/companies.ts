import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/auth";
import type { CompanyStatusValue } from "@/lib/schemas/company";

export interface ListCompaniesParams {
  search?: string;
  status?: CompanyStatusValue | "ALL";
  tagIds?: string[];
  industry?: string;
  archived?: boolean;
  page?: number;
  pageSize?: number;
  sort?: "name" | "lastContact";
}

export async function listCompanies(params: ListCompaniesParams = {}) {
  const userId = await getCurrentUserId();
  const {
    search = "",
    status = "ALL",
    tagIds = [],
    industry,
    archived = false,
    page = 1,
    pageSize = 20,
    sort = "name",
  } = params;

  const where: Prisma.CompanyWhereInput = {
    userId,
    archivedAt: archived ? { not: null } : null,
  };

  const trimmed = search.trim();
  if (trimmed.length > 0) {
    where.OR = [
      { name: { contains: trimmed, mode: "insensitive" } },
      { industry: { contains: trimmed, mode: "insensitive" } },
    ];
  }
  if (status && status !== "ALL") {
    where.status = status;
  }
  if (industry) {
    where.industry = industry;
  }
  if (tagIds.length > 0) {
    where.tags = { some: { id: { in: tagIds } } };
  }

  const [total, rows] = await Promise.all([
    prisma.company.count({ where }),
    prisma.company.findMany({
      where,
      orderBy: sort === "name" ? { name: "asc" } : { updatedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        name: true,
        industry: true,
        status: true,
        updatedAt: true,
        tags: { select: { id: true, name: true, color: true } },
        _count: { select: { contactLinks: true } },
        interactions: {
          orderBy: { occurredAt: "desc" },
          take: 1,
          select: { occurredAt: true },
        },
      },
    }),
  ]);

  let items = rows.map((c) => ({
    id: c.id,
    name: c.name,
    industry: c.industry,
    status: c.status,
    contactCount: c._count.contactLinks,
    lastContactAt: c.interactions[0]?.occurredAt ?? null,
    tags: c.tags,
  }));

  if (sort === "lastContact") {
    items = items.sort((a, b) => {
      const at = a.lastContactAt?.getTime() ?? 0;
      const bt = b.lastContactAt?.getTime() ?? 0;
      return bt - at;
    });
  }

  return { items, total, page, pageSize };
}

export async function getCompanyById(id: string) {
  const userId = await getCurrentUserId();
  return prisma.company.findFirst({
    where: { id, userId },
    select: {
      id: true,
      name: true,
      industry: true,
      website: true,
      phone: true,
      address: true,
      status: true,
      notes: true,
      archivedAt: true,
      createdAt: true,
      updatedAt: true,
      tags: { select: { id: true, name: true, color: true }, orderBy: { name: "asc" } },
      contactLinks: {
        select: {
          isPrimary: true,
          roleAtCo: true,
          contact: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              title: true,
              decisionRole: true,
              email: true,
            },
          },
        },
      },
      interactions: {
        orderBy: { occurredAt: "desc" },
        take: 20,
        select: {
          id: true,
          type: true,
          subject: true,
          summary: true,
          occurredAt: true,
          contact: { select: { id: true, firstName: true, lastName: true } },
        },
      },
      reminders: {
        where: { completed: false },
        orderBy: { dueDate: "asc" },
        select: { id: true, title: true, dueDate: true },
      },
    },
  });
}

export async function listIndustriesForUser(): Promise<string[]> {
  const userId = await getCurrentUserId();
  const rows = await prisma.company.findMany({
    where: { userId, industry: { not: null } },
    select: { industry: true },
    distinct: ["industry"],
    take: 200,
  });
  return rows
    .map((r) => r.industry)
    .filter((v): v is string => Boolean(v))
    .sort((a, b) => a.localeCompare(b));
}
