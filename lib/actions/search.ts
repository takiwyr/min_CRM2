"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/auth";

export type SearchHit =
  | { kind: "company"; id: string; title: string; subtitle: string | null }
  | { kind: "contact"; id: string; title: string; subtitle: string | null }
  | { kind: "interaction"; id: string; title: string; subtitle: string | null };

export interface GlobalSearchResult {
  companies: SearchHit[];
  contacts: SearchHit[];
  interactions: SearchHit[];
}

export async function globalSearch(query: string): Promise<GlobalSearchResult> {
  const userId = await getCurrentUserId();
  const q = query.trim();
  if (q.length === 0) {
    return { companies: [], contacts: [], interactions: [] };
  }

  const [companies, contacts, interactions] = await Promise.all([
    prisma.company.findMany({
      where: {
        userId,
        archivedAt: null,
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { industry: { contains: q, mode: "insensitive" } },
        ],
      },
      select: { id: true, name: true, industry: true, status: true },
      take: 5,
      orderBy: { updatedAt: "desc" },
    }),
    prisma.contact.findMany({
      where: {
        userId,
        archivedAt: null,
        OR: [
          { firstName: { contains: q, mode: "insensitive" } },
          { lastName: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
          { title: { contains: q, mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        title: true,
        email: true,
      },
      take: 5,
      orderBy: { updatedAt: "desc" },
    }),
    prisma.interaction.findMany({
      where: {
        userId,
        OR: [
          { subject: { contains: q, mode: "insensitive" } },
          { summary: { contains: q, mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        subject: true,
        type: true,
        occurredAt: true,
      },
      take: 5,
      orderBy: { occurredAt: "desc" },
    }),
  ]);

  return {
    companies: companies.map((c) => ({
      kind: "company" as const,
      id: c.id,
      title: c.name,
      subtitle: [c.industry, c.status].filter(Boolean).join(" · ") || null,
    })),
    contacts: contacts.map((c) => ({
      kind: "contact" as const,
      id: c.id,
      title: `${c.firstName} ${c.lastName}`.trim(),
      subtitle: [c.title, c.email].filter(Boolean).join(" · ") || null,
    })),
    interactions: interactions.map((i) => ({
      kind: "interaction" as const,
      id: i.id,
      title: i.subject,
      subtitle: `${i.type} · ${i.occurredAt.toISOString().slice(0, 10)}`,
    })),
  };
}
