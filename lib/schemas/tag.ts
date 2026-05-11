import { z } from "zod";

const HEX_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export const TagUpsertSchema = z.object({
  id: z.string().cuid().optional(),
  name: z
    .string()
    .trim()
    .min(1, "Tên tag không được trống")
    .max(40, "Tối đa 40 ký tự"),
  color: z
    .string()
    .trim()
    .regex(HEX_COLOR, "Mã màu hex không hợp lệ")
    .optional()
    .nullable()
    .or(z.literal("").transform(() => null)),
});

export type TagUpsertInput = z.infer<typeof TagUpsertSchema>;

export const TagDeleteSchema = z.object({ id: z.string().cuid() });
