import "server-only";
import { cache } from "react";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/auth";
import type { DecisionRoleValue } from "@/lib/schemas/contact";

export interface ListContactsParams {
  search?: string;
  decisionRole?: DecisionRoleValue | "ALL";
  tagIds?: string[];
  companyId?: string;
  archived?: boolean;
  page?: number;
  pageSize?: number;
}

export async function listContacts(params: ListContactsParams = {}) {
  const userId = await getCurrentUserId();
  const {
    search = "",
    decisionRole = "ALL",
    tagIds = [],
    companyId,
    archived = false,
    page = 1,
    pageSize = 20,
  } = params;

  const where: Prisma.ContactWhereInput = {
    userId,
    archivedAt: archived ? { not: null } : null,
  };

  const trimmed = search.trim();
  if (trimmed.length > 0) {
    where.OR = [
      { firstName: { contains: trimmed, mode: "insensitive" } },
      { lastName: { contains: trimmed, mode: "insensitive" } },
      { email: { contains: trimmed, mode: "insensitive" } },
      { title: { contains: trimmed, mode: "insensitive" } },
      {
        companyLinks: {
          some: { company: { name: { contains: trimmed, mode: "insensitive" } } },
        },
      },
    ];
  }
  if (decisionRole && decisionRole !== "ALL") {
    where.decisionRole = decisionRole;
  }
  if (tagIds.length > 0) {
    where.tags = { some: { id: { in: tagIds } } };
  }
  if (companyId) {
    where.companyLinks = { some: { companyId } };
  }

  const [total, rows] = await Promise.all([
    prisma.contact.count({ where }),
    prisma.contact.findMany({
      where,
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        title: true,
        email: true,
        decisionRole: true,
        updatedAt: true,
        tags: { select: { id: true, name: true, color: true } },
        companyLinks: {
          select: {
            isPrimary: true,
            roleAtCo: true,
            company: { select: { id: true, name: true } },
          },
        },
        interactions: {
          orderBy: { occurredAt: "desc" },
          take: 1,
          select: { occurredAt: true },
        },
      },
    }),
  ]);

  const items = rows.map((r) => {
    const primary =
      r.companyLinks.find((l) => l.isPrimary) ?? r.companyLinks[0] ?? null;
    return {
      id: r.id,
      firstName: r.firstName,
      lastName: r.lastName,
      title: r.title,
      email: r.email,
      decisionRole: r.decisionRole,
      tags: r.tags,
      primaryCompany: primary?.company ?? null,
      lastContactAt: r.interactions[0]?.occurredAt ?? null,
    };
  });

  return { items, total, page, pageSize };
}

export async function getContactById(id: string) {
  const userId = await getCurrentUserId();
  return prisma.contact.findFirst({
    where: { id, userId },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      title: true,
      decisionRole: true,
      email: true,
      phone: true,
      linkedinUrl: true,
      birthday: true,
      notes: true,
      archivedAt: true,
      createdAt: true,
      updatedAt: true,
      tags: {
        select: { id: true, name: true, color: true },
        orderBy: { name: "asc" },
      },
      companyLinks: {
        orderBy: [{ isPrimary: "desc" }],
        select: {
          isPrimary: true,
          roleAtCo: true,
          startDate: true,
          endDate: true,
          company: {
            select: { id: true, name: true, status: true, industry: true },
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
          company: { select: { id: true, name: true } },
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

export const listCompaniesForPicker = cache(async () => {
  const userId = await getCurrentUserId();
  return prisma.company.findMany({
    where: { userId, archivedAt: null },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
});
