"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/auth";
import { TagUpsertSchema, TagDeleteSchema } from "@/lib/schemas/tag";

export type ActionResult<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; message: string; fieldErrors?: Record<string, string[]> };

export async function upsertTag(input: unknown): Promise<ActionResult<{ id: string }>> {
  const userId = await getCurrentUserId();
  const parsed = TagUpsertSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Dữ liệu không hợp lệ",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }
  const { id, name, color } = parsed.data;

  try {
    if (id) {
      const existing = await prisma.tag.findFirst({ where: { id, userId } });
      if (!existing) return { ok: false, message: "Không tìm thấy tag" };
      const updated = await prisma.tag.update({
        where: { id },
        data: { name, color: color ?? null },
      });
      revalidatePath("/settings");
      return { ok: true, data: { id: updated.id } };
    }

    const tag = await prisma.tag.upsert({
      where: { userId_name: { userId, name } },
      create: { userId, name, color: color ?? null },
      update: { color: color ?? null },
    });
    revalidatePath("/settings");
    return { ok: true, data: { id: tag.id } };
  } catch (e) {
    if (
      typeof e === "object" &&
      e !== null &&
      "code" in e &&
      (e as { code: string }).code === "P2002"
    ) {
      return { ok: false, message: "Tên tag đã tồn tại" };
    }
    throw e;
  }
}

export async function deleteTag(input: unknown): Promise<ActionResult<{ id: string }>> {
  const userId = await getCurrentUserId();
  const parsed = TagDeleteSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "ID không hợp lệ" };
  }
  const existing = await prisma.tag.findFirst({
    where: { id: parsed.data.id, userId },
  });
  if (!existing) return { ok: false, message: "Không tìm thấy tag" };
  await prisma.tag.delete({ where: { id: parsed.data.id } });
  revalidatePath("/settings");
  return { ok: true, data: { id: parsed.data.id } };
}

export async function listTags() {
  const userId = await getCurrentUserId();
  return prisma.tag.findMany({
    where: { userId },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      color: true,
      _count: { select: { companies: true, contacts: true } },
    },
  });
}

export async function searchTags(query: string) {
  const userId = await getCurrentUserId();
  const q = query.trim();
  return prisma.tag.findMany({
    where: {
      userId,
      ...(q.length > 0 ? { name: { contains: q, mode: "insensitive" } } : {}),
    },
    orderBy: { name: "asc" },
    take: 20,
    select: { id: true, name: true, color: true },
  });
}
