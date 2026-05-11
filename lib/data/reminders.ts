import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/auth";

export type ReminderListBucket = "overdue" | "today" | "upcoming" | "completed";

export interface ListRemindersParams {
  bucket?: ReminderListBucket | "all";
  search?: string;
  contactId?: string;
  companyId?: string;
  page?: number;
  pageSize?: number;
}

function startOfTodayUtc() {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0)
  );
}

function endOfTodayUtc() {
  const now = new Date();
  return new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      23,
      59,
      59,
      999
    )
  );
}

export async function listReminders(params: ListRemindersParams = {}) {
  const userId = await getCurrentUserId();
  const {
    bucket = "all",
    search = "",
    contactId,
    companyId,
    page = 1,
    pageSize = 50,
  } = params;

  const where: Prisma.ReminderWhereInput = { userId };
  const trimmed = search.trim();
  if (trimmed.length > 0) {
    where.OR = [
      { title: { contains: trimmed, mode: "insensitive" } },
      { notes: { contains: trimmed, mode: "insensitive" } },
    ];
  }
  if (contactId) where.contactId = contactId;
  if (companyId) where.companyId = companyId;

  const todayStart = startOfTodayUtc();
  const todayEnd = endOfTodayUtc();

  if (bucket === "overdue") {
    where.completed = false;
    where.dueDate = { lt: todayStart };
  } else if (bucket === "today") {
    where.completed = false;
    where.dueDate = { gte: todayStart, lte: todayEnd };
  } else if (bucket === "upcoming") {
    where.completed = false;
    where.dueDate = { gt: todayEnd };
  } else if (bucket === "completed") {
    where.completed = true;
  }

  const orderBy: Prisma.ReminderOrderByWithRelationInput[] =
    bucket === "completed"
      ? [{ completedAt: "desc" }]
      : [{ dueDate: "asc" }, { createdAt: "asc" }];

  const [total, rows] = await Promise.all([
    prisma.reminder.count({ where }),
    prisma.reminder.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        title: true,
        notes: true,
        dueDate: true,
        completed: true,
        completedAt: true,
        createdAt: true,
        contact: { select: { id: true, firstName: true, lastName: true } },
        company: { select: { id: true, name: true } },
      },
    }),
  ]);

  return { items: rows, total, page, pageSize };
}

export async function getReminderBuckets() {
  const userId = await getCurrentUserId();
  const todayStart = startOfTodayUtc();
  const todayEnd = endOfTodayUtc();

  const baseSelect = {
    id: true,
    title: true,
    notes: true,
    dueDate: true,
    completed: true,
    completedAt: true,
    createdAt: true,
    contact: { select: { id: true, firstName: true, lastName: true } },
    company: { select: { id: true, name: true } },
  } satisfies Prisma.ReminderSelect;

  const [overdue, today, upcoming] = await Promise.all([
    prisma.reminder.findMany({
      where: { userId, completed: false, dueDate: { lt: todayStart } },
      orderBy: [{ dueDate: "asc" }, { createdAt: "asc" }],
      take: 100,
      select: baseSelect,
    }),
    prisma.reminder.findMany({
      where: {
        userId,
        completed: false,
        dueDate: { gte: todayStart, lte: todayEnd },
      },
      orderBy: [{ dueDate: "asc" }, { createdAt: "asc" }],
      take: 100,
      select: baseSelect,
    }),
    prisma.reminder.findMany({
      where: { userId, completed: false, dueDate: { gt: todayEnd } },
      orderBy: [{ dueDate: "asc" }, { createdAt: "asc" }],
      take: 100,
      select: baseSelect,
    }),
  ]);

  return { overdue, today, upcoming };
}

export async function getOpenReminderCounts() {
  const userId = await getCurrentUserId();
  const todayStart = startOfTodayUtc();
  const todayEnd = endOfTodayUtc();

  const [overdue, today, upcoming] = await Promise.all([
    prisma.reminder.count({
      where: { userId, completed: false, dueDate: { lt: todayStart } },
    }),
    prisma.reminder.count({
      where: {
        userId,
        completed: false,
        dueDate: { gte: todayStart, lte: todayEnd },
      },
    }),
    prisma.reminder.count({
      where: { userId, completed: false, dueDate: { gt: todayEnd } },
    }),
  ]);

  return { overdue, today, upcoming };
}
