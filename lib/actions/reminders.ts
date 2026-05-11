"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/auth";
import {
  ReminderCreateSchema,
  ReminderUpdateSchema,
  ReminderToggleSchema,
  ReminderDeleteSchema,
  ReminderSnoozeSchema,
} from "@/lib/schemas/reminder";
import type { ActionResult } from "@/lib/actions/tags";

async function ensureContact(userId: string, contactId: string | undefined) {
  if (!contactId) return;
  const found = await prisma.contact.findFirst({
    where: { id: contactId, userId },
    select: { id: true },
  });
  if (!found) throw new Error("Liên hệ không hợp lệ");
}

async function ensureCompany(userId: string, companyId: string | undefined) {
  if (!companyId) return;
  const found = await prisma.company.findFirst({
    where: { id: companyId, userId },
    select: { id: true },
  });
  if (!found) throw new Error("Doanh nghiệp không hợp lệ");
}

function parseDateOnly(d: string) {
  return new Date(`${d}T09:00:00.000Z`);
}

function revalidateReminderPaths(
  contactId?: string | null,
  companyId?: string | null
) {
  revalidatePath("/reminders");
  revalidatePath("/");
  if (contactId) revalidatePath(`/contacts/${contactId}`);
  if (companyId) revalidatePath(`/companies/${companyId}`);
}

export async function createReminder(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  const userId = await getCurrentUserId();
  const parsed = ReminderCreateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Dữ liệu không hợp lệ",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }
  const data = parsed.data;
  await ensureContact(userId, data.contactId);
  await ensureCompany(userId, data.companyId);

  const created = await prisma.reminder.create({
    data: {
      userId,
      title: data.title,
      notes: data.notes,
      dueDate: parseDateOnly(data.dueDate),
      contactId: data.contactId ?? null,
      companyId: data.companyId ?? null,
    },
    select: { id: true },
  });
  revalidateReminderPaths(data.contactId, data.companyId);
  return { ok: true, data: { id: created.id } };
}

export async function updateReminder(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  const userId = await getCurrentUserId();
  const parsed = ReminderUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Dữ liệu không hợp lệ",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }
  const { id, ...data } = parsed.data;
  const existing = await prisma.reminder.findFirst({
    where: { id, userId },
    select: { id: true, contactId: true, companyId: true },
  });
  if (!existing) return { ok: false, message: "Không tìm thấy nhắc nhở" };

  await ensureContact(userId, data.contactId);
  await ensureCompany(userId, data.companyId);

  await prisma.reminder.update({
    where: { id },
    data: {
      title: data.title,
      notes: data.notes,
      dueDate: parseDateOnly(data.dueDate),
      contactId: data.contactId ?? null,
      companyId: data.companyId ?? null,
    },
  });
  revalidateReminderPaths(existing.contactId, existing.companyId);
  if (data.contactId && data.contactId !== existing.contactId) {
    revalidatePath(`/contacts/${data.contactId}`);
  }
  if (data.companyId && data.companyId !== existing.companyId) {
    revalidatePath(`/companies/${data.companyId}`);
  }
  return { ok: true, data: { id } };
}

export async function toggleReminderComplete(
  input: unknown
): Promise<ActionResult<{ id: string; completed: boolean }>> {
  const userId = await getCurrentUserId();
  const parsed = ReminderToggleSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Dữ liệu không hợp lệ" };

  const existing = await prisma.reminder.findFirst({
    where: { id: parsed.data.id, userId },
    select: { id: true, contactId: true, companyId: true },
  });
  if (!existing) return { ok: false, message: "Không tìm thấy nhắc nhở" };

  await prisma.reminder.update({
    where: { id: parsed.data.id },
    data: {
      completed: parsed.data.completed,
      completedAt: parsed.data.completed ? new Date() : null,
    },
  });
  revalidateReminderPaths(existing.contactId, existing.companyId);
  return {
    ok: true,
    data: { id: parsed.data.id, completed: parsed.data.completed },
  };
}

export async function snoozeReminder(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  const userId = await getCurrentUserId();
  const parsed = ReminderSnoozeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Dữ liệu không hợp lệ" };

  const existing = await prisma.reminder.findFirst({
    where: { id: parsed.data.id, userId },
    select: { id: true, dueDate: true, contactId: true, companyId: true },
  });
  if (!existing) return { ok: false, message: "Không tìm thấy nhắc nhở" };

  const next = new Date(existing.dueDate);
  next.setUTCDate(next.getUTCDate() + parsed.data.days);

  await prisma.reminder.update({
    where: { id: parsed.data.id },
    data: { dueDate: next, completed: false, completedAt: null },
  });
  revalidateReminderPaths(existing.contactId, existing.companyId);
  return { ok: true, data: { id: parsed.data.id } };
}

export async function deleteReminder(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  const userId = await getCurrentUserId();
  const parsed = ReminderDeleteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "ID không hợp lệ" };

  const existing = await prisma.reminder.findFirst({
    where: { id: parsed.data.id, userId },
    select: { id: true, contactId: true, companyId: true },
  });
  if (!existing) return { ok: false, message: "Không tìm thấy nhắc nhở" };

  await prisma.reminder.delete({ where: { id: parsed.data.id } });
  revalidateReminderPaths(existing.contactId, existing.companyId);
  return { ok: true, data: { id: parsed.data.id } };
}
