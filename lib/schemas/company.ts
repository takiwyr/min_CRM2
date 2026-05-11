import { z } from "zod";

export const COMPANY_STATUSES = ["ACTIVE", "PROSPECT", "DORMANT", "LOST"] as const;
export type CompanyStatusValue = (typeof COMPANY_STATUSES)[number];

export const COMPANY_STATUS_LABEL: Record<CompanyStatusValue, string> = {
  ACTIVE: "Active",
  PROSPECT: "Prospect",
  DORMANT: "Dormant",
  LOST: "Lost",
};

const optionalString = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .or(z.literal("").transform(() => undefined));

const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .url("URL không hợp lệ")
  .optional()
  .or(z.literal("").transform(() => undefined));

export const CompanyCreateSchema = z.object({
  name: z.string().trim().min(1, "Tên doanh nghiệp là bắt buộc").max(200),
  industry: optionalString(120),
  website: optionalUrl,
  phone: optionalString(60),
  address: optionalString(300),
  status: z.enum(COMPANY_STATUSES).default("ACTIVE"),
  notes: z.string().trim().max(20000).optional().or(z.literal("").transform(() => undefined)),
  tagIds: z.array(z.string().cuid()).default([]),
});

export type CompanyCreateInput = z.infer<typeof CompanyCreateSchema>;

export const CompanyUpdateSchema = CompanyCreateSchema.extend({
  id: z.string().cuid(),
});
export type CompanyUpdateInput = z.infer<typeof CompanyUpdateSchema>;

export const CompanyArchiveSchema = z.object({ id: z.string().cuid() });
