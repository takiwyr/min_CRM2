"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/auth";
import {
  CompanyCreateSchema,
  CompanyUpdateSchema,
  CompanyArchiveSchema,
} from "@/lib/schemas/company";
import type { ActionResult } from "@/lib/actions/tags";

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

export async function createCompany(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  const userId = await getCurrentUserId();
  const parsed = CompanyCreateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Dữ liệu không hợp lệ",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }
  const { tagIds, ...data } = parsed.data;
  await ensureTagsBelongToUser(userId, tagIds);

  const company = await prisma.company.create({
    data: {
      userId,
      name: data.name,
      industry: data.industry,
      website: data.website,
      phone: data.phone,
      address: data.address,
      status: data.status,
      notes: data.notes,
      tags:
        tagIds.length > 0
          ? { connect: tagIds.map((id) => ({ id })) }
          : undefined,
    },
    select: { id: true },
  });

  revalidatePath("/companies");
  return { ok: true, data: { id: company.id } };
}

export async function updateCompany(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  const userId = await getCurrentUserId();
  const parsed = CompanyUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Dữ liệu không hợp lệ",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }
  const { id, tagIds, ...data } = parsed.data;
  const existing = await prisma.company.findFirst({ where: { id, userId } });
  if (!existing) return { ok: false, message: "Không tìm thấy doanh nghiệp" };

  await ensureTagsBelongToUser(userId, tagIds);

  await prisma.company.update({
    where: { id },
    data: {
      name: data.name,
      industry: data.industry,
      website: data.website,
      phone: data.phone,
      address: data.address,
      status: data.status,
      notes: data.notes,
      tags: { set: tagIds.map((tid) => ({ id: tid })) },
    },
  });

  revalidatePath("/companies");
  revalidatePath(`/companies/${id}`);
  return { ok: true, data: { id } };
}

export async function archiveCompany(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  const userId = await getCurrentUserId();
  const parsed = CompanyArchiveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "ID không hợp lệ" };
  const existing = await prisma.company.findFirst({
    where: { id: parsed.data.id, userId },
  });
  if (!existing) return { ok: false, message: "Không tìm thấy doanh nghiệp" };
  await prisma.company.update({
    where: { id: parsed.data.id },
    data: { archivedAt: new Date() },
  });
  revalidatePath("/companies");
  revalidatePath(`/companies/${parsed.data.id}`);
  return { ok: true, data: { id: parsed.data.id } };
}

export async function unarchiveCompany(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  const userId = await getCurrentUserId();
  const parsed = CompanyArchiveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "ID không hợp lệ" };
  const existing = await prisma.company.findFirst({
    where: { id: parsed.data.id, userId },
  });
  if (!existing) return { ok: false, message: "Không tìm thấy doanh nghiệp" };
  await prisma.company.update({
    where: { id: parsed.data.id },
    data: { archivedAt: null },
  });
  revalidatePath("/companies");
  revalidatePath(`/companies/${parsed.data.id}`);
  return { ok: true, data: { id: parsed.data.id } };
}

export async function createCompanyAndRedirect(input: unknown) {
  const result = await createCompany(input);
  if (!result.ok) return result;
  redirect(`/companies/${result.data.id}`);
}
