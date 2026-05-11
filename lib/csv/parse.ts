import Papa from "papaparse";
import {
  CompanyImportRowSchema,
  ContactImportRowSchema,
  IMPORT_COMPANY_HEADERS,
  IMPORT_CONTACT_HEADERS,
  type CompanyImportRow,
  type ContactImportRow,
  normalizeStatus,
  normalizeDecisionRole,
  splitTags,
} from "@/lib/schemas/import";

export interface ParsedRow<T> {
  rowNumber: number;
  raw: Record<string, string>;
  data: T | null;
  errors: string[];
}

export interface ParseResult<T> {
  headers: string[];
  rows: ParsedRow<T>[];
  fileErrors: string[];
}

function normalizeHeader(h: string): string {
  return h.trim().replace(/^﻿/, "");
}

function checkHeaders(actual: string[], required: readonly string[]): string[] {
  const errors: string[] = [];
  const lowerActual = actual.map((h) => h.toLowerCase());
  const lowerRequired = required.map((h) => h.toLowerCase());

  const missingRequired: string[] = [];
  if (!lowerActual.includes("name") && lowerRequired.includes("name")) {
    missingRequired.push("name");
  }
  if (!lowerActual.includes("firstname") && lowerRequired.includes("firstname")) {
    missingRequired.push("firstName");
  }
  if (!lowerActual.includes("lastname") && lowerRequired.includes("lastname")) {
    missingRequired.push("lastName");
  }
  if (missingRequired.length > 0) {
    errors.push(
      `Thiếu cột bắt buộc: ${missingRequired.join(", ")}`
    );
  }

  for (const h of actual) {
    if (h && !lowerRequired.includes(h.toLowerCase())) {
      errors.push(`Cột không nhận diện được: "${h}" (sẽ bỏ qua)`);
    }
  }
  return errors;
}

function pickField(row: Record<string, string>, name: string): string | undefined {
  const lower = name.toLowerCase();
  for (const key of Object.keys(row)) {
    if (key.toLowerCase() === lower) {
      const v = row[key];
      return typeof v === "string" ? v : undefined;
    }
  }
  return undefined;
}

export function parseCompanyCsv(text: string): ParseResult<CompanyImportRow> {
  const result = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: normalizeHeader,
    dynamicTyping: false,
  });

  const headers = (result.meta.fields ?? []).map(normalizeHeader);
  const fileErrors = checkHeaders(headers, IMPORT_COMPANY_HEADERS);
  for (const err of result.errors) {
    fileErrors.push(`Lỗi parse CSV: ${err.message}${err.row !== undefined ? ` (dòng ${err.row + 2})` : ""}`);
  }

  const rows: ParsedRow<CompanyImportRow>[] = [];
  const seenNames = new Map<string, number>();

  result.data.forEach((raw, idx) => {
    const rowNumber = idx + 2;
    const errors: string[] = [];

    const statusRaw = pickField(raw, "status");
    const normalizedStatus = normalizeStatus(statusRaw);
    if (statusRaw && statusRaw.trim() && !normalizedStatus) {
      errors.push(
        `status "${statusRaw}" không hợp lệ (chỉ chấp nhận ACTIVE/PROSPECT/DORMANT/LOST hoặc tiếng Việt tương đương)`
      );
    }

    const tagsRaw = pickField(raw, "tags");
    const tagList = splitTags(tagsRaw);

    const candidate = {
      name: pickField(raw, "name") ?? "",
      industry: pickField(raw, "industry") ?? "",
      website: pickField(raw, "website") ?? "",
      phone: pickField(raw, "phone") ?? "",
      address: pickField(raw, "address") ?? "",
      status: normalizedStatus ?? "ACTIVE",
      notes: pickField(raw, "notes") ?? "",
      tags: tagList,
    };

    const parsed = CompanyImportRowSchema.safeParse(candidate);
    let data: CompanyImportRow | null = null;
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        errors.push(issue.message);
      }
    } else {
      data = parsed.data;
      const nameKey = data.name.trim().toLowerCase();
      const seenAt = seenNames.get(nameKey);
      if (seenAt !== undefined) {
        errors.push(`name trùng với dòng ${seenAt} trong cùng file`);
        data = null;
      } else {
        seenNames.set(nameKey, rowNumber);
      }
    }

    if (errors.length > 0) data = null;
    rows.push({ rowNumber, raw, data, errors });
  });

  return { headers, rows, fileErrors };
}

export function parseContactCsv(text: string): ParseResult<ContactImportRow> {
  const result = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: normalizeHeader,
    dynamicTyping: false,
  });

  const headers = (result.meta.fields ?? []).map(normalizeHeader);
  const fileErrors = checkHeaders(headers, IMPORT_CONTACT_HEADERS);
  for (const err of result.errors) {
    fileErrors.push(`Lỗi parse CSV: ${err.message}${err.row !== undefined ? ` (dòng ${err.row + 2})` : ""}`);
  }

  const rows: ParsedRow<ContactImportRow>[] = [];
  const seenEmails = new Map<string, number>();
  const seenIdentities = new Map<string, number>();

  result.data.forEach((raw, idx) => {
    const rowNumber = idx + 2;
    const errors: string[] = [];

    const decisionRoleRaw = pickField(raw, "decisionRole");
    const normalizedRole = normalizeDecisionRole(decisionRoleRaw);
    if (decisionRoleRaw && decisionRoleRaw.trim() && !normalizedRole) {
      errors.push(
        `decisionRole "${decisionRoleRaw}" không hợp lệ (chỉ chấp nhận DECISION_MAKER/INFLUENCER/CHAMPION/GATEKEEPER/USER hoặc tiếng Việt tương đương)`
      );
    }

    const tagsRaw = pickField(raw, "tags");
    const tagList = splitTags(tagsRaw);

    const candidate = {
      firstName: pickField(raw, "firstName") ?? "",
      lastName: pickField(raw, "lastName") ?? "",
      title: pickField(raw, "title") ?? "",
      decisionRole: normalizedRole,
      email: pickField(raw, "email") ?? "",
      phone: pickField(raw, "phone") ?? "",
      linkedinUrl: pickField(raw, "linkedinUrl") ?? "",
      birthday: pickField(raw, "birthday") ?? "",
      notes: pickField(raw, "notes") ?? "",
      tags: tagList,
      primaryCompanyName: pickField(raw, "primaryCompanyName") ?? "",
    };

    const parsed = ContactImportRowSchema.safeParse(candidate);
    let data: ContactImportRow | null = null;
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        errors.push(issue.message);
      }
    } else {
      data = parsed.data;
      if (data.email) {
        const emailKey = data.email.toLowerCase();
        const seenAt = seenEmails.get(emailKey);
        if (seenAt !== undefined) {
          errors.push(`email trùng với dòng ${seenAt} trong cùng file`);
          data = null;
        } else {
          seenEmails.set(emailKey, rowNumber);
        }
      }
      if (data) {
        const identityKey = `${data.firstName.toLowerCase()}|${data.lastName.toLowerCase()}|${(data.primaryCompanyName ?? "").toLowerCase()}`;
        const seenAt = seenIdentities.get(identityKey);
        if (seenAt !== undefined) {
          errors.push(
            `firstName+lastName${data.primaryCompanyName ? "+primaryCompanyName" : ""} trùng với dòng ${seenAt} trong cùng file`
          );
          data = null;
        } else {
          seenIdentities.set(identityKey, rowNumber);
        }
      }
    }

    if (errors.length > 0) data = null;
    rows.push({ rowNumber, raw, data, errors });
  });

  return { headers, rows, fileErrors };
}
