import { z } from "zod";
import { COMPANY_STATUSES, type CompanyStatusValue } from "./company";
import { DECISION_ROLES, type DecisionRoleValue } from "./contact";

export const IMPORT_COMPANY_HEADERS = [
  "name",
  "industry",
  "website",
  "phone",
  "address",
  "status",
  "notes",
  "tags",
] as const;

export const IMPORT_CONTACT_HEADERS = [
  "firstName",
  "lastName",
  "title",
  "decisionRole",
  "email",
  "phone",
  "linkedinUrl",
  "birthday",
  "notes",
  "tags",
  "primaryCompanyName",
] as const;

export const STATUS_VI_MAP: Record<string, CompanyStatusValue> = {
  "hoạt động": "ACTIVE",
  "hoat dong": "ACTIVE",
  active: "ACTIVE",
  "tiềm năng": "PROSPECT",
  "tiem nang": "PROSPECT",
  prospect: "PROSPECT",
  "ngủ đông": "DORMANT",
  "ngu dong": "DORMANT",
  dormant: "DORMANT",
  "đã mất": "LOST",
  "da mat": "LOST",
  lost: "LOST",
};

export const DECISION_ROLE_VI_MAP: Record<string, DecisionRoleValue> = {
  "người quyết định": "DECISION_MAKER",
  "nguoi quyet dinh": "DECISION_MAKER",
  "decision maker": "DECISION_MAKER",
  "decision_maker": "DECISION_MAKER",
  "người ảnh hưởng": "INFLUENCER",
  "nguoi anh huong": "INFLUENCER",
  influencer: "INFLUENCER",
  champion: "CHAMPION",
  "gác cổng": "GATEKEEPER",
  "gac cong": "GATEKEEPER",
  gatekeeper: "GATEKEEPER",
  "người dùng": "USER",
  "nguoi dung": "USER",
  user: "USER",
};

export function normalizeStatus(raw: string | undefined): CompanyStatusValue | undefined {
  if (!raw) return undefined;
  const key = raw.trim().toLowerCase();
  if (!key) return undefined;
  if ((COMPANY_STATUSES as readonly string[]).includes(key.toUpperCase())) {
    return key.toUpperCase() as CompanyStatusValue;
  }
  return STATUS_VI_MAP[key];
}

export function normalizeDecisionRole(
  raw: string | undefined
): DecisionRoleValue | undefined {
  if (!raw) return undefined;
  const key = raw.trim().toLowerCase();
  if (!key) return undefined;
  if ((DECISION_ROLES as readonly string[]).includes(key.toUpperCase())) {
    return key.toUpperCase() as DecisionRoleValue;
  }
  return DECISION_ROLE_VI_MAP[key];
}

export function splitTags(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/[;,]/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
}

const optionalString = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} tối đa ${max} ký tự`)
    .optional()
    .or(z.literal("").transform(() => undefined));

const optionalUrl = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} tối đa ${max} ký tự`)
    .url(`${label} không phải URL hợp lệ`)
    .optional()
    .or(z.literal("").transform(() => undefined));

const optionalEmail = z
  .string()
  .trim()
  .max(200, "email tối đa 200 ký tự")
  .email("email không hợp lệ")
  .optional()
  .or(z.literal("").transform(() => undefined));

const optionalDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "ngày phải có định dạng YYYY-MM-DD")
  .refine((s) => {
    const [y, m, d] = s.split("-").map(Number) as [number, number, number];
    if (m < 1 || m > 12 || d < 1 || d > 31) return false;
    const dt = new Date(Date.UTC(y, m - 1, d));
    return (
      dt.getUTCFullYear() === y &&
      dt.getUTCMonth() === m - 1 &&
      dt.getUTCDate() === d
    );
  }, "ngày không tồn tại (tháng/ngày sai)")
  .optional()
  .or(z.literal("").transform(() => undefined));

export const CompanyImportRowSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "name là bắt buộc")
    .max(200, "name tối đa 200 ký tự"),
  industry: optionalString(120, "industry"),
  website: optionalUrl(500, "website"),
  phone: optionalString(60, "phone"),
  address: optionalString(300, "address"),
  status: z
    .enum(COMPANY_STATUSES)
    .default("ACTIVE"),
  notes: z
    .string()
    .trim()
    .max(20000, "notes tối đa 20000 ký tự")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  tags: z.array(z.string().trim().min(1).max(40)).default([]),
});
export type CompanyImportRow = z.infer<typeof CompanyImportRowSchema>;

export const ContactImportRowSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, "firstName là bắt buộc")
    .max(80, "firstName tối đa 80 ký tự"),
  lastName: z
    .string()
    .trim()
    .min(1, "lastName là bắt buộc")
    .max(80, "lastName tối đa 80 ký tự"),
  title: optionalString(120, "title"),
  decisionRole: z.enum(DECISION_ROLES).optional(),
  email: optionalEmail,
  phone: optionalString(60, "phone"),
  linkedinUrl: optionalUrl(500, "linkedinUrl"),
  birthday: optionalDate,
  notes: z
    .string()
    .trim()
    .max(20000, "notes tối đa 20000 ký tự")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  tags: z.array(z.string().trim().min(1).max(40)).default([]),
  primaryCompanyName: optionalString(200, "primaryCompanyName"),
});
export type ContactImportRow = z.infer<typeof ContactImportRowSchema>;

export type DuplicateMode = "skip" | "update";

export interface ImportResult {
  inserted: number;
  updated: number;
  skipped: number;
  failed: number;
}
