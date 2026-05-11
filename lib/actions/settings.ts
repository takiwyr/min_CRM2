"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/auth";
import {
  ProfileUpdateSchema,
  PasswordUpdateSchema,
} from "@/lib/schemas/settings";

export type ActionResult<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; message: string; fieldErrors?: Record<string, string[]> };

export async function updateProfile(
  input: unknown
): Promise<ActionResult<{ name: string }>> {
  const userId = await getCurrentUserId();
  const parsed = ProfileUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Dữ liệu không hợp lệ",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { name: parsed.data.name },
    select: { name: true },
  });
  revalidatePath("/settings");
  revalidatePath("/");
  return { ok: true, data: { name: updated.name ?? "" } };
}

export async function updatePassword(
  input: unknown
): Promise<ActionResult<{ updated: true }>> {
  const userId = await getCurrentUserId();
  const parsed = PasswordUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Dữ liệu không hợp lệ",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true },
  });
  if (!user) {
    return { ok: false, message: "Không tìm thấy tài khoản" };
  }

  const matches = await bcrypt.compare(
    parsed.data.currentPassword,
    user.passwordHash
  );
  if (!matches) {
    return {
      ok: false,
      message: "Mật khẩu hiện tại không đúng",
      fieldErrors: { currentPassword: ["Mật khẩu hiện tại không đúng"] },
    };
  }

  const newHash = await bcrypt.hash(parsed.data.newPassword, 10);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: newHash },
  });
  revalidatePath("/settings");
  return { ok: true, data: { updated: true } };
}
