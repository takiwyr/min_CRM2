import "server-only";
import { cache } from "react";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/auth";
import type { InteractionTypeValue } from "@/lib/schemas/interaction";

export interface ListInteractionsParams {
  search?: string;
  type?: InteractionTypeValue | "ALL";
  contactId?: string;
  companyId?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

export async function listInteractions(params: ListInteractionsParams = {}) {
  const userId = await getCurrentUserId();
  const {
    search = "",
    type = "ALL",
    contactId,
    companyId,
    from,
    to,
    page = 1,
    pageSize = 30,
  } = params;

  const where: Prisma.InteractionWhereInput = { userId };

  const trimmed = search.trim();
  if (trimmed.length > 0) {
    where.OR = [
      { subject: { contains: trimmed, mode: "insensitive" } },
      { summary: { contains: trimmed, mode: "insensitive" } },
      { nextSteps: { contains: trimmed, mode: "insensitive" } },
    ];
  }
  if (type && type !== "ALL") where.type = type;
  if (contactId) where.contactId = contactId;
  if (companyId) where.companyId = companyId;
  if (from || to) {
    where.occurredAt = {};
    if (from) where.occurredAt.gte = new Date(`${from}T00:00:00.000Z`);
    if (to) where.occurredAt.lte = new Date(`${to}T23:59:59.999Z`);
  }

  const [total, rows] = await Promise.all([
    prisma.interaction.count({ where }),
    prisma.interaction.findMany({
      where,
      orderBy: { occurredAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        type: true,
        subject: true,
        summary: true,
        nextSteps: true,
        occurredAt: true,
        contact: {
          select: { id: true, firstName: true, lastName: true },
        },
        company: { select: { id: true, name: true } },
      },
    }),
  ]);

  return { items: rows, total, page, pageSize };
}

export async function getInteractionById(id: string) {
  const userId = await getCurrentUserId();
  return prisma.interaction.findFirst({
    where: { id, userId },
    select: {
      id: true,
      type: true,
      subject: true,
      summary: true,
      nextSteps: true,
      occurredAt: true,
      contact: { select: { id: true, firstName: true, lastName: true } },
      company: { select: { id: true, name: true } },
    },
  });
}

export const listContactsForPicker = cache(async () => {
  const userId = await getCurrentUserId();
  const rows = await prisma.contact.findMany({
    where: { userId, archivedAt: null },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    select: {
      id: true,
      firstName: true,
      lastName: true,
      title: true,
      companyLinks: {
        where: { isPrimary: true },
        take: 1,
        select: { company: { select: { id: true, name: true } } },
      },
    },
  });
  return rows.map((r) => ({
    id: r.id,
    firstName: r.firstName,
    lastName: r.lastName,
    title: r.title,
    primaryCompany: r.companyLinks[0]?.company ?? null,
  }));
});
