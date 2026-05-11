import { z } from "zod";

export const DECISION_ROLES = [
  "DECISION_MAKER",
  "INFLUENCER",
  "CHAMPION",
  "GATEKEEPER",
  "USER",
] as const;
export type DecisionRoleValue = (typeof DECISION_ROLES)[number];

export const DECISION_ROLE_LABEL: Record<DecisionRoleValue, string> = {
  DECISION_MAKER: "Decision Maker",
  INFLUENCER: "Influencer",
  CHAMPION: "Champion",
  GATEKEEPER: "Gatekeeper",
  USER: "User",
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

const optionalEmail = z
  .string()
  .trim()
  .max(200)
  .email("Email không hợp lệ")
  .optional()
  .or(z.literal("").transform(() => undefined));

const optionalDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày không hợp lệ (YYYY-MM-DD)")
  .optional()
  .or(z.literal("").transform(() => undefined));

export const CompanyLinkSchema = z
  .object({
    companyId: z.string().cuid(),
    isPrimary: z.boolean().default(false),
    roleAtCo: optionalString(120),
    startDate: optionalDate,
  })
  .refine((v) => !!v.companyId, { message: "Chọn công ty" });

const ContactBaseSchema = z.object({
  firstName: z.string().trim().min(1, "Tên là bắt buộc").max(80),
  lastName: z.string().trim().min(1, "Họ là bắt buộc").max(80),
  title: optionalString(120),
  decisionRole: z.enum(DECISION_ROLES).optional().or(z.literal("").transform(() => undefined)),
  email: optionalEmail,
  phone: optionalString(60),
  linkedinUrl: optionalUrl,
  birthday: optionalDate,
  notes: z
    .string()
    .trim()
    .max(20000)
    .optional()
    .or(z.literal("").transform(() => undefined)),
  tagIds: z.array(z.string().cuid()).default([]),
  companyLinks: z.array(CompanyLinkSchema).default([]),
});

function refinePrimary<T extends { companyLinks: { companyId: string; isPrimary: boolean }[] }>(
  schema: z.ZodType<T>
) {
  return schema.superRefine((val, ctx) => {
    const links = val.companyLinks;
    if (links.length === 0) return;
    const ids = new Set<string>();
    for (let i = 0; i < links.length; i++) {
      const link = links[i];
      if (ids.has(link.companyId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["companyLinks", i, "companyId"],
          message: "Công ty đã được liên kết",
        });
      }
      ids.add(link.companyId);
    }
    const primaryCount = links.filter((l) => l.isPrimary).length;
    if (primaryCount === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["companyLinks"],
        message: "Phải có ít nhất một công ty được đánh dấu primary",
      });
    } else if (primaryCount > 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["companyLinks"],
        message: "Chỉ được chọn một công ty làm primary",
      });
    }
  });
}

export const ContactCreateSchema = refinePrimary(ContactBaseSchema);
export type ContactCreateInput = z.infer<typeof ContactCreateSchema>;

export const ContactUpdateSchema = refinePrimary(
  ContactBaseSchema.extend({ id: z.string().cuid() })
);
export type ContactUpdateInput = z.infer<typeof ContactUpdateSchema>;

export const ContactArchiveSchema = z.object({ id: z.string().cuid() });

export const LinkCompanySchema = z
  .object({
    contactId: z.string().cuid(),
    companyId: z.string().cuid(),
    isPrimary: z.boolean().default(false),
    roleAtCo: optionalString(120),
    startDate: optionalDate,
  });

export const UnlinkCompanySchema = z.object({
  contactId: z.string().cuid(),
  companyId: z.string().cuid(),
});

export const SetPrimaryCompanySchema = z.object({
  contactId: z.string().cuid(),
  companyId: z.string().cuid(),
});
