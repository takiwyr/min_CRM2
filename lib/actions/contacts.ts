"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/auth";
import {
  ContactCreateSchema,
  ContactUpdateSchema,
  ContactArchiveSchema,
  LinkCompanySchema,
  UnlinkCompanySchema,
  SetPrimaryCompanySchema,
} from "@/lib/schemas/contact";
import type { ActionResult } from "@/lib/actions/tags";

async function ensureCompaniesBelongToUser(userId: string, companyIds: string[]) {
  if (companyIds.length === 0) return;
  const found = await prisma.company.findMany({
    where: { userId, id: { in: companyIds } },
    select: { id: true },
  });
  if (found.length !== companyIds.length) {
    throw new Error("Một số công ty không hợp lệ");
  }
}

async function ensureTagsBelongToUser(userId: string, tagIds: string[]) {
  if (tagIds.length === 0) return;
  const found = await prisma.tag.findMany({
    where: { userId, id: { in: tagIds } },
    select: { id: true },
  });
  if (found.length !== tagIds.length) {
    throw new Error("Một số tag không hợp lệ");
  }
}

function parseDate(d: string | undefined): Date | null {
  if (!d) return null;
  const parsed = new Date(`${d}T00:00:00.000Z`);
  return isNaN(parsed.getTime()) ? null : parsed;
}

export async function createContact(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  const userId = await getCurrentUserId();
  const parsed = ContactCreateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Dữ liệu không hợp lệ",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const data = parsed.data;
  await ensureTagsBelongToUser(userId, data.tagIds);
  await ensureCompaniesBelongToUser(
    userId,
    data.companyLinks.map((l) => l.companyId)
  );

  const contact = await prisma.contact.create({
    data: {
      userId,
      firstName: data.firstName,
      lastName: data.lastName,
      title: data.title,
      decisionRole: data.decisionRole as
        | "DECISION_MAKER"
        | "INFLUENCER"
        | "CHAMPION"
        | "GATEKEEPER"
        | "USER"
        | undefined,
      email: data.email,
      phone: data.phone,
      linkedinUrl: data.linkedinUrl,
      birthday: parseDate(data.birthday),
      notes: data.notes,
      tags:
        data.tagIds.length > 0
          ? { connect: data.tagIds.map((id) => ({ id })) }
          : undefined,
      companyLinks:
        data.companyLinks.length > 0
          ? {
              create: data.companyLinks.map((link) => ({
                companyId: link.companyId,
                isPrimary: link.isPrimary,
                roleAtCo: link.roleAtCo,
                startDate: parseDate(link.startDate),
              })),
            }
          : undefined,
    },
    select: { id: true },
  });

  revalidatePath("/contacts");
  for (const link of data.companyLinks) {
    revalidatePath(`/companies/${link.companyId}`);
  }
  return { ok: true, data: { id: contact.id } };
}

export async function updateContact(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  const userId = await getCurrentUserId();
  const parsed = ContactUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Dữ liệu không hợp lệ",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }
  const { id, ...data } = parsed.data;
  const existing = await prisma.contact.findFirst({
    where: { id, userId },
    select: { id: true, companyLinks: { select: { companyId: true } } },
  });
  if (!existing) return { ok: false, message: "Không tìm thấy liên hệ" };

  await ensureTagsBelongToUser(userId, data.tagIds);
  const newCompanyIds = data.companyLinks.map((l) => l.companyId);
  await ensureCompaniesBelongToUser(userId, newCompanyIds);

  const oldCompanyIds = existing.companyLinks.map((l) => l.companyId);

  await prisma.$transaction(async (tx) => {
    await tx.contact.update({
      where: { id },
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        title: data.title,
        decisionRole: data.decisionRole as
          | "DECISION_MAKER"
          | "INFLUENCER"
          | "CHAMPION"
          | "GATEKEEPER"
          | "USER"
          | undefined,
        email: data.email,
        phone: data.phone,
        linkedinUrl: data.linkedinUrl,
        birthday: parseDate(data.birthday),
        notes: data.notes,
        tags: { set: data.tagIds.map((tid) => ({ id: tid })) },
      },
    });
    await tx.contactCompany.deleteMany({ where: { contactId: id } });
    if (data.companyLinks.length > 0) {
      await tx.contactCompany.createMany({
        data: data.companyLinks.map((link) => ({
          contactId: id,
          companyId: link.companyId,
          isPrimary: link.isPrimary,
          roleAtCo: link.roleAtCo,
          startDate: parseDate(link.startDate),
        })),
      });
    }
  });

  revalidatePath("/contacts");
  revalidatePath(`/contacts/${id}`);
  for (const cid of new Set([...oldCompanyIds, ...newCompanyIds])) {
    revalidatePath(`/companies/${cid}`);
  }
  return { ok: true, data: { id } };
}

export async function archiveContact(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  const userId = await getCurrentUserId();
  const parsed = ContactArchiveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "ID không hợp lệ" };
  const existing = await prisma.contact.findFirst({
    where: { id: parsed.data.id, userId },
  });
  if (!existing) return { ok: false, message: "Không tìm thấy liên hệ" };
  await prisma.contact.update({
    where: { id: parsed.data.id },
    data: { archivedAt: new Date() },
  });
  revalidatePath("/contacts");
  revalidatePath(`/contacts/${parsed.data.id}`);
  return { ok: true, data: { id: parsed.data.id } };
}

export async function unarchiveContact(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  const userId = await getCurrentUserId();
  const parsed = ContactArchiveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "ID không hợp lệ" };
  const existing = await prisma.contact.findFirst({
    where: { id: parsed.data.id, userId },
  });
  if (!existing) return { ok: false, message: "Không tìm thấy liên hệ" };
  await prisma.contact.update({
    where: { id: parsed.data.id },
    data: { archivedAt: null },
  });
  revalidatePath("/contacts");
  revalidatePath(`/contacts/${parsed.data.id}`);
  return { ok: true, data: { id: parsed.data.id } };
}

export async function linkContactToCompany(
  input: unknown
): Promise<ActionResult<{ contactId: string; companyId: string }>> {
  const userId = await getCurrentUserId();
  const parsed = LinkCompanySchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Dữ liệu không hợp lệ" };

  const { contactId, companyId, isPrimary, roleAtCo, startDate } = parsed.data;
  const [contact, company] = await Promise.all([
    prisma.contact.findFirst({ where: { id: contactId, userId } }),
    prisma.company.findFirst({ where: { id: companyId, userId } }),
  ]);
  if (!contact || !company) return { ok: false, message: "Không tìm thấy" };

  await prisma.$transaction(async (tx) => {
    if (isPrimary) {
      await tx.contactCompany.updateMany({
        where: { contactId },
        data: { isPrimary: false },
      });
    }
    await tx.contactCompany.upsert({
      where: { contactId_companyId: { contactId, companyId } },
      create: {
        contactId,
        companyId,
        isPrimary,
        roleAtCo,
        startDate: parseDate(startDate),
      },
      update: {
        isPrimary,
        roleAtCo,
        startDate: parseDate(startDate),
      },
    });
  });

  revalidatePath(`/contacts/${contactId}`);
  revalidatePath(`/companies/${companyId}`);
  return { ok: true, data: { contactId, companyId } };
}

export async function unlinkContactFromCompany(
  input: unknown
): Promise<ActionResult<{ contactId: string; companyId: string }>> {
  const userId = await getCurrentUserId();
  const parsed = UnlinkCompanySchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Dữ liệu không hợp lệ" };
  const { contactId, companyId } = parsed.data;

  const link = await prisma.contactCompany.findUnique({
    where: { contactId_companyId: { contactId, companyId } },
    select: { contact: { select: { userId: true } } },
  });
  if (!link || link.contact.userId !== userId) {
    return { ok: false, message: "Không tìm thấy liên kết" };
  }
  await prisma.contactCompany.delete({
    where: { contactId_companyId: { contactId, companyId } },
  });
  revalidatePath(`/contacts/${contactId}`);
  revalidatePath(`/companies/${companyId}`);
  return { ok: true, data: { contactId, companyId } };
}

export async function setPrimaryCompanyForContact(
  input: unknown
): Promise<ActionResult<{ contactId: string; companyId: string }>> {
  const userId = await getCurrentUserId();
  const parsed = SetPrimaryCompanySchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Dữ liệu không hợp lệ" };
  const { contactId, companyId } = parsed.data;

  const contact = await prisma.contact.findFirst({
    where: { id: contactId, userId },
    select: { id: true },
  });
  if (!contact) return { ok: false, message: "Không tìm thấy liên hệ" };

  const link = await prisma.contactCompany.findUnique({
    where: { contactId_companyId: { contactId, companyId } },
  });
  if (!link) return { ok: false, message: "Không tìm thấy liên kết" };

  await prisma.$transaction(async (tx) => {
    await tx.contactCompany.updateMany({
      where: { contactId },
      data: { isPrimary: false },
    });
    await tx.contactCompany.update({
      where: { contactId_companyId: { contactId, companyId } },
      data: { isPrimary: true },
    });
  });

  revalidatePath(`/contacts/${contactId}`);
  return { ok: true, data: { contactId, companyId } };
}
