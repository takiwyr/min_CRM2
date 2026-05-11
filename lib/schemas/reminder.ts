import { z } from "zod";

const optionalString = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .or(z.literal("").transform(() => undefined));

const optionalCuid = z
  .string()
  .cuid()
  .optional()
  .or(z.literal("").transform(() => undefined));

const ReminderBase = z
  .object({
    title: z.string().trim().min(1, "Tiêu đề là bắt buộc").max(200),
    notes: optionalString(5000),
    dueDate: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày không hợp lệ (YYYY-MM-DD)"),
    contactId: optionalCuid,
    companyId: optionalCuid,
  })
  .superRefine((val, ctx) => {
    if (!val.contactId && !val.companyId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["contactId"],
        message: "Phải chọn liên hệ hoặc doanh nghiệp",
      });
    }
  });

export const ReminderCreateSchema = ReminderBase;
export type ReminderCreateInput = z.infer<typeof ReminderCreateSchema>;

export const ReminderUpdateSchema = z
  .object({
    id: z.string().cuid(),
    title: z.string().trim().min(1).max(200),
    notes: optionalString(5000),
    dueDate: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày không hợp lệ (YYYY-MM-DD)"),
    contactId: optionalCuid,
    companyId: optionalCuid,
  })
  .superRefine((val, ctx) => {
    if (!val.contactId && !val.companyId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["contactId"],
        message: "Phải chọn liên hệ hoặc doanh nghiệp",
      });
    }
  });
export type ReminderUpdateInput = z.infer<typeof ReminderUpdateSchema>;

export const ReminderToggleSchema = z.object({
  id: z.string().cuid(),
  completed: z.boolean(),
});

export const ReminderDeleteSchema = z.object({ id: z.string().cuid() });

export const ReminderSnoozeSchema = z.object({
  id: z.string().cuid(),
  days: z.number().int().min(1).max(365),
});
