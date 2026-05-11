import { z } from "zod";

export const INTERACTION_TYPES = [
  "CALL",
  "EMAIL",
  "MEETING",
  "NOTE",
  "MESSAGE",
  "EVENT",
] as const;
export type InteractionTypeValue = (typeof INTERACTION_TYPES)[number];

export const INTERACTION_TYPE_LABEL: Record<InteractionTypeValue, string> = {
  CALL: "Cuộc gọi",
  EMAIL: "Email",
  MEETING: "Cuộc họp",
  NOTE: "Ghi chú",
  MESSAGE: "Tin nhắn",
  EVENT: "Sự kiện",
};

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

const InteractionBaseSchema = z
  .object({
    type: z.enum(INTERACTION_TYPES),
    occurredAt: z
      .string()
      .trim()
      .min(1, "Chọn thời gian")
      .refine((v) => !isNaN(new Date(v).getTime()), "Thời gian không hợp lệ"),
    subject: z.string().trim().min(1, "Tiêu đề là bắt buộc").max(200),
    summary: optionalString(20000),
    nextSteps: optionalString(2000),
    contactId: optionalCuid,
    companyId: optionalCuid,
    createReminder: z.boolean().default(false),
    reminderDueDate: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày không hợp lệ (YYYY-MM-DD)")
      .optional()
      .or(z.literal("").transform(() => undefined)),
  })
  .superRefine((val, ctx) => {
    if (!val.contactId && !val.companyId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["contactId"],
        message: "Phải chọn liên hệ hoặc doanh nghiệp",
      });
    }
    if (val.createReminder && !val.reminderDueDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["reminderDueDate"],
        message: "Chọn ngày đến hạn",
      });
    }
  });

export const InteractionCreateSchema = InteractionBaseSchema;
export type InteractionCreateInput = z.infer<typeof InteractionCreateSchema>;

const InteractionUpdateBase = z
  .object({
    id: z.string().cuid(),
    type: z.enum(INTERACTION_TYPES),
    occurredAt: z
      .string()
      .trim()
      .min(1)
      .refine((v) => !isNaN(new Date(v).getTime()), "Thời gian không hợp lệ"),
    subject: z.string().trim().min(1).max(200),
    summary: optionalString(20000),
    nextSteps: optionalString(2000),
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

export const InteractionUpdateSchema = InteractionUpdateBase;
export type InteractionUpdateInput = z.infer<typeof InteractionUpdateSchema>;

export const InteractionDeleteSchema = z.object({ id: z.string().cuid() });
