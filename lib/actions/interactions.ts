"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/auth";
import {
  InteractionCreateSchema,
  InteractionUpdateSchema,
  InteractionDeleteSchema,
} from "@/lib/schemas/interaction";
import type { ActionResult } from "@/lib/actions/tags";

async function ensureContactBelongsToUser(
  userId: string,
  contactId: string | undefined
) {
  if (!contactId) return;
  const found = await prisma.contact.findFirst({
    where: { id: contactId, userId },
    select: { id: true },
  });
  if (!found) throw new Error("Liên hệ không hợp lệ");
}

async function ensureCompanyBelongsToUser(
  userId: string,
  companyId: string | undefined
) {
  if (!companyId) return;
  const found = await prisma.company.findFirst({
    where: { id: companyId, userId },
    select: { id: true },
  });
  if (!found) throw new Error("Doanh nghiệp không hợp lệ");
}

function parseDateOnly(d: string | undefined): Date | null {
  if (!d) return null;
  const parsed = new Date(`${d}T09:00:00.000Z`);
  return isNaN(parsed.getTime()) ? null : parsed;
}

export async function logInteraction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  const userId = await getCurrentUserId();
  const parsed = InteractionCreateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Dữ liệu không hợp lệ",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }
  const data = parsed.data;

  await ensureContactBelongsToUser(userId, data.contactId);
  await ensureCompanyBelongsToUser(userId, data.companyId);

  const occurredAt = new Date(data.occurredAt);

  const interaction = await prisma.$transaction(async (tx) => {
    const created = await tx.interaction.create({
      data: {
        userId,
        type: data.type,
        occurredAt,
        subject: data.subject,
        summary: data.summary,
        nextSteps: data.nextSteps,
        contactId: data.contactId ?? null,
        companyId: data.companyId ?? null,
      },
      select: { id: true },
    });

    if (data.createReminder && data.reminderDueDate) {
      const dueDate = parseDateOnly(data.reminderDueDate);
      if (dueDate) {
        await tx.reminder.create({
          data: {
            userId,
            title: data.nextSteps?.slice(0, 200) || data.subject,
            dueDate,
            contactId: data.contactId ?? null,
            companyId: data.companyId ?? null,
          },
        });
      }
    }

    return created;
  });

  revalidatePath("/interactions");
  revalidatePath("/");
  if (data.contactId) revalidatePath(`/contacts/${data.contactId}`);
  if (data.companyId) revalidatePath(`/companies/${data.companyId}`);
  if (data.createReminder) revalidatePath("/reminders");

  return { ok: true, data: { id: interaction.id } };
}

export async function updateInteraction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  const userId = await getCurrentUserId();
  const parsed = InteractionUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Dữ liệu không hợp lệ",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }
  const { id, ...data } = parsed.data;

  const existing = await prisma.interaction.findFirst({
    where: { id, userId },
    select: { id: true, contactId: true, companyId: true },
  });
  if (!existing) return { ok: false, message: "Không tìm thấy tương tác" };

  await ensureContactBelongsToUser(userId, data.contactId);
  await ensureCompanyBelongsToUser(userId, data.companyId);

  await prisma.interaction.update({
    where: { id },
    data: {
      type: data.type,
      occurredAt: new Date(data.occurredAt),
      subject: data.subject,
      summary: data.summary,
      nextSteps: data.nextSteps,
      contactId: data.contactId ?? null,
      companyId: data.companyId ?? null,
    },
  });

  revalidatePath("/interactions");
  revalidatePath("/");
  for (const cid of new Set(
    [existing.contactId, data.contactId].filter(Boolean) as string[]
  )) {
    revalidatePath(`/contacts/${cid}`);
  }
  for (const cid of new Set(
    [existing.companyId, data.companyId].filter(Boolean) as string[]
  )) {
    revalidatePath(`/companies/${cid}`);
  }
  return { ok: true, data: { id } };
}

export async function deleteInteraction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  const userId = await getCurrentUserId();
  const parsed = InteractionDeleteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "ID không hợp lệ" };

  const existing = await prisma.interaction.findFirst({
    where: { id: parsed.data.id, userId },
    select: { id: true, contactId: true, companyId: true },
  });
  if (!existing) return { ok: false, message: "Không tìm thấy tương tác" };

  await prisma.interaction.delete({ where: { id: parsed.data.id } });

  revalidatePath("/interactions");
  revalidatePath("/");
  if (existing.contactId) revalidatePath(`/contacts/${existing.contactId}`);
  if (existing.companyId) revalidatePath(`/companies/${existing.companyId}`);
  return { ok: true, data: { id: parsed.data.id } };
}
