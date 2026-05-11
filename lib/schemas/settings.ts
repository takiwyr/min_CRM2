import { z } from "zod";

export const ProfileUpdateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { message: "Vui lòng nhập tên" })
    .max(100, { message: "Tên tối đa 100 ký tự" }),
});

export type ProfileUpdateInput = z.infer<typeof ProfileUpdateSchema>;

export const PasswordUpdateSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, { message: "Vui lòng nhập mật khẩu hiện tại" }),
    newPassword: z
      .string()
      .min(8, { message: "Mật khẩu mới tối thiểu 8 ký tự" })
      .max(128, { message: "Mật khẩu tối đa 128 ký tự" }),
    confirmPassword: z.string().min(1, { message: "Vui lòng xác nhận mật khẩu" }),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirmPassword"],
  })
  .refine((d) => d.currentPassword !== d.newPassword, {
    message: "Mật khẩu mới phải khác mật khẩu hiện tại",
    path: ["newPassword"],
  });

export type PasswordUpdateInput = z.infer<typeof PasswordUpdateSchema>;
