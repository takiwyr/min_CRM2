import "server-only";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/auth";

function startOfTodayUtc() {
  const n = new Date();
  return new Date(
    Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate(), 0, 0, 0)
  );
}

function endOfTodayUtc() {
  const n = new Date();
  return new Date(
    Date.UTC(
      n.getUTCFullYear(),
      n.getUTCMonth(),
      n.getUTCDate(),
      23,
      59,
      59,
      999
    )
  );
}

export async function getDashboardStats() {
  const userId = await getCurrentUserId();
  const todayStart = startOfTodayUtc();
  const sevenDaysAgo = new Date(todayStart);
  sevenDaysAgo.setUTCDate(sevenDaysAgo.getUTCDate() - 7);

  const [
    activeCompanies,
    activeContacts,
    interactionsLast7,
    overdueReminders,
  ] = await Promise.all([
    prisma.company.count({ where: { userId, archivedAt: null } }),
    prisma.contact.count({ where: { userId, archivedAt: null } }),
    prisma.interaction.count({
      where: { userId, occurredAt: { gte: sevenDaysAgo } },
    }),
    prisma.reminder.count({
      where: { userId, completed: false, dueDate: { lt: todayStart } },
    }),
  ]);

  return {
    activeCompanies,
    activeContacts,
    interactionsLast7,
    overdueReminders,
  };
}

export async function getRecentInteractions(limit = 5) {
  const userId = await getCurrentUserId();
  return prisma.interaction.findMany({
    where: { userId },
    orderBy: { occurredAt: "desc" },
    take: limit,
    select: {
      id: true,
      type: true,
      subject: true,
      occurredAt: true,
      contact: { select: { id: true, firstName: true, lastName: true } },
      company: { select: { id: true, name: true } },
    },
  });
}

export async function getNeedsAttentionCompanies(limit = 5) {
  const userId = await getCurrentUserId();
  const cutoff = new Date();
  cutoff.setUTCDate(cutoff.getUTCDate() - 30);

  const rows = await prisma.company.findMany({
    where: {
      userId,
      archivedAt: null,
      status: { in: ["PROSPECT", "ACTIVE"] },
    },
    orderBy: { updatedAt: "desc" },
    take: 50,
    select: {
      id: true,
      name: true,
      status: true,
      updatedAt: true,
      interactions: {
        orderBy: { occurredAt: "desc" },
        take: 1,
        select: { occurredAt: true },
      },
    },
  });

  return rows
    .map((co) => {
      const last = co.interactions[0]?.occurredAt ?? null;
      const days = last
        ? Math.floor(
            (Date.now() - last.getTime()) / (1000 * 60 * 60 * 24)
          )
        : null;
      return {
        id: co.id,
        name: co.name,
        status: co.status,
        lastInteractionAt: last,
        daysSince: days,
      };
    })
    .filter((c) => c.lastInteractionAt === null || (c.daysSince ?? 0) >= 30)
    .sort((a, b) => {
      const da = a.daysSince ?? 9999;
      const db = b.daysSince ?? 9999;
      return db - da;
    })
    .slice(0, limit);
}

export async function getUpcomingBirthdays(limit = 5) {
  const userId = await getCurrentUserId();
  const contacts = await prisma.contact.findMany({
    where: {
      userId,
      archivedAt: null,
      birthday: { not: null },
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      birthday: true,
      title: true,
    },
  });

  const now = new Date();
  const today = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );

  const upcoming = contacts
    .map((c) => {
      const b = c.birthday!;
      const next = new Date(
        Date.UTC(today.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate())
      );
      if (next.getTime() < today.getTime()) {
        next.setUTCFullYear(next.getUTCFullYear() + 1);
      }
      const daysUntil = Math.round(
        (next.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
      );
      return { ...c, nextBirthday: next, daysUntil };
    })
    .filter((c) => c.daysUntil <= 30)
    .sort((a, b) => a.daysUntil - b.daysUntil)
    .slice(0, limit);

  return upcoming;
}

export interface ContactToContactToday {
  id: string;
  firstName: string;
  lastName: string;
  title: string | null;
  primaryCompany: { id: string; name: string } | null;
  reminderCount: number;
  earliestDueAt: Date;
}

export async function getContactsToContactToday(
  limit = 5
): Promise<ContactToContactToday[]> {
  const userId = await getCurrentUserId();
  const todayStart = startOfTodayUtc();
  const todayEnd = endOfTodayUtc();

  const reminders = await prisma.reminder.findMany({
    where: {
      userId,
      completed: false,
      contactId: { not: null },
      dueDate: { gte: todayStart, lte: todayEnd },
    },
    orderBy: { dueDate: "asc" },
    select: {
      dueDate: true,
      contact: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          title: true,
          companyLinks: {
            where: { isPrimary: true },
            take: 1,
            select: {
              company: { select: { id: true, name: true } },
            },
          },
        },
      },
    },
  });

  const map = new Map<string, ContactToContactToday>();
  for (const r of reminders) {
    if (!r.contact) continue;
    const existing = map.get(r.contact.id);
    if (existing) {
      existing.reminderCount += 1;
      continue;
    }
    map.set(r.contact.id, {
      id: r.contact.id,
      firstName: r.contact.firstName,
      lastName: r.contact.lastName,
      title: r.contact.title,
      primaryCompany: r.contact.companyLinks[0]?.company ?? null,
      reminderCount: 1,
      earliestDueAt: r.dueDate,
    });
  }

  return Array.from(map.values())
    .sort((a, b) => {
      const dt = a.earliestDueAt.getTime() - b.earliestDueAt.getTime();
      if (dt !== 0) return dt;
      const ln = a.lastName.localeCompare(b.lastName);
      if (ln !== 0) return ln;
      return a.firstName.localeCompare(b.firstName);
    })
    .slice(0, limit);
}
