"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/auth";
import { parseCompanyCsv, parseContactCsv } from "@/lib/csv/parse";
import {
  type CompanyImportRow,
  type ContactImportRow,
  type DuplicateMode,
  type ImportResult,
} from "@/lib/schemas/import";
import type { ActionResult } from "@/lib/actions/tags";

const DEFAULT_TAG_COLOR = "#94a3b8";
const BATCH_SIZE = 200;

export interface PreviewRow<T> {
  rowNumber: number;
  raw: Record<string, string>;
  data: T | null;
  errors: string[];
  duplicateExisting: boolean;
}

export interface PreviewPayload<T> {
  headers: string[];
  fileErrors: string[];
  rows: PreviewRow<T>[];
  validCount: number;
  errorCount: number;
  duplicateCount: number;
  totalRows: number;
}

async function readFileText(formData: FormData): Promise<{ text: string; error?: string }> {
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { text: "", error: "Không tìm thấy file trong form" };
  }
  if (file.size === 0) {
    return { text: "", error: "File rỗng" };
  }
  if (file.size > 2 * 1024 * 1024) {
    return { text: "", error: "File vượt quá 2 MB" };
  }
  const name = file.name.toLowerCase();
  if (!name.endsWith(".csv")) {
    return { text: "", error: "Chỉ chấp nhận file .csv" };
  }
  const text = await file.text();
  return { text };
}

export async function previewCompanyCsv(
  formData: FormData
): Promise<ActionResult<PreviewPayload<CompanyImportRow>>> {
  const userId = await getCurrentUserId();

  const { text, error } = await readFileText(formData);
  if (error) return { ok: false, message: error };

  const parsed = parseCompanyCsv(text);

  const validNames = parsed.rows
    .filter((r) => r.data !== null)
    .map((r) => r.data!.name.trim().toLowerCase());

  const existing = validNames.length
    ? await prisma.company.findMany({
        where: { userId },
        select: { name: true },
      })
    : [];
  const existingSet = new Set(existing.map((c) => c.name.trim().toLowerCase()));

  const previewRows: PreviewRow<CompanyImportRow>[] = parsed.rows.map((r) => ({
    rowNumber: r.rowNumber,
    raw: r.raw,
    data: r.data,
    errors: r.errors,
    duplicateExisting: r.data
      ? existingSet.has(r.data.name.trim().toLowerCase())
      : false,
  }));

  const validCount = previewRows.filter(
    (r) => r.data !== null && r.errors.length === 0
  ).length;
  const errorCount = previewRows.filter((r) => r.errors.length > 0).length;
  const duplicateCount = previewRows.filter((r) => r.duplicateExisting).length;

  return {
    ok: true,
    data: {
      headers: parsed.headers,
      fileErrors: parsed.fileErrors,
      rows: previewRows,
      validCount,
      errorCount,
      duplicateCount,
      totalRows: previewRows.length,
    },
  };
}

export async function previewContactCsv(
  formData: FormData
): Promise<ActionResult<PreviewPayload<ContactImportRow>>> {
  const userId = await getCurrentUserId();

  const { text, error } = await readFileText(formData);
  if (error) return { ok: false, message: error };

  const parsed = parseContactCsv(text);

  const validRows = parsed.rows.filter((r) => r.data !== null);

  const referencedCompanyNames = Array.from(
    new Set(
      validRows
        .map((r) => r.data!.primaryCompanyName?.trim())
        .filter((n): n is string => !!n && n.length > 0)
        .map((n) => n.toLowerCase())
    )
  );
  const referencedEmails = Array.from(
    new Set(
      validRows
        .map((r) => r.data!.email?.trim())
        .filter((e): e is string => !!e && e.length > 0)
        .map((e) => e.toLowerCase())
    )
  );

  const [existingCompanies, existingContacts] = await Promise.all([
    referencedCompanyNames.length
      ? prisma.company.findMany({
          where: { userId },
          select: { id: true, name: true },
        })
      : Promise.resolve([]),
    prisma.contact.findMany({
      where: { userId },
      select: {
        firstName: true,
        lastName: true,
        email: true,
        companyLinks: {
          where: { isPrimary: true },
          take: 1,
          select: { company: { select: { name: true } } },
        },
      },
    }),
  ]);

  const existingCompanyNames = new Set(
    existingCompanies.map((c) => c.name.trim().toLowerCase())
  );
  const existingEmailSet = new Set(
    existingContacts
      .map((c) => c.email?.trim().toLowerCase())
      .filter((e): e is string => !!e)
  );
  const existingIdentitySet = new Set(
    existingContacts.map((c) => {
      const company = c.companyLinks[0]?.company.name.trim().toLowerCase() ?? "";
      return `${c.firstName.trim().toLowerCase()}|${c.lastName.trim().toLowerCase()}|${company}`;
    })
  );

  const previewRows: PreviewRow<ContactImportRow>[] = parsed.rows.map((r) => {
    const errors = [...r.errors];
    let data = r.data;
    let duplicateExisting = false;

    if (data) {
      if (
        data.primaryCompanyName &&
        !existingCompanyNames.has(data.primaryCompanyName.trim().toLowerCase())
      ) {
        errors.push(
          `Doanh nghiệp chính "${data.primaryCompanyName}" chưa tồn tại — vui lòng import danh sách doanh nghiệp trước hoặc tạo thủ công`
        );
        data = null;
      }
    }

    if (data) {
      const emailKey = data.email?.trim().toLowerCase();
      if (emailKey && existingEmailSet.has(emailKey)) {
        duplicateExisting = true;
      }
      const identityKey = `${data.firstName.trim().toLowerCase()}|${data.lastName.trim().toLowerCase()}|${(data.primaryCompanyName ?? "").trim().toLowerCase()}`;
      if (existingIdentitySet.has(identityKey)) {
        duplicateExisting = true;
      }
    }

    return {
      rowNumber: r.rowNumber,
      raw: r.raw,
      data,
      errors,
      duplicateExisting,
    };
  });

  const validCount = previewRows.filter(
    (r) => r.data !== null && r.errors.length === 0
  ).length;
  const errorCount = previewRows.filter((r) => r.errors.length > 0).length;
  const duplicateCount = previewRows.filter((r) => r.duplicateExisting).length;

  return {
    ok: true,
    data: {
      headers: parsed.headers,
      fileErrors: parsed.fileErrors,
      rows: previewRows,
      validCount,
      errorCount,
      duplicateCount,
      totalRows: previewRows.length,
    },
  };
}

async function resolveTagIds(
  tx: Prisma.TransactionClient,
  userId: string,
  tagNames: string[]
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (tagNames.length === 0) return map;

  const unique = Array.from(
    new Set(tagNames.map((t) => t.trim()).filter((t) => t.length > 0))
  );

  for (const name of unique) {
    const tag = await tx.tag.upsert({
      where: { userId_name: { userId, name } },
      create: { userId, name, color: DEFAULT_TAG_COLOR },
      update: {},
      select: { id: true, name: true },
    });
    map.set(tag.name.toLowerCase(), tag.id);
  }
  return map;
}

export async function commitCompanyImport(input: {
  rows: CompanyImportRow[];
  mode: DuplicateMode;
}): Promise<ActionResult<ImportResult>> {
  const userId = await getCurrentUserId();
  const { rows, mode } = input;

  if (!Array.isArray(rows) || rows.length === 0) {
    return { ok: false, message: "Không có dòng nào để import" };
  }
  if (rows.length > 5000) {
    return { ok: false, message: "Tối đa 5000 dòng cho mỗi lần import" };
  }
  if (mode !== "skip" && mode !== "update") {
    return { ok: false, message: "Mode không hợp lệ" };
  }

  let inserted = 0;
  let updated = 0;
  let skipped = 0;
  let failed = 0;

  for (let start = 0; start < rows.length; start += BATCH_SIZE) {
    const batch = rows.slice(start, start + BATCH_SIZE);
    const allTagNames = batch.flatMap((r) => r.tags);

    try {
      await prisma.$transaction(async (tx) => {
        const tagMap = await resolveTagIds(tx, userId, allTagNames);
        const existing = await tx.company.findMany({
          where: { userId },
          select: { id: true, name: true },
        });
        const existingByLower = new Map(
          existing.map((c) => [c.name.trim().toLowerCase(), c])
        );

        for (const row of batch) {
          const lowerName = row.name.trim().toLowerCase();
          const dupe = existingByLower.get(lowerName);
          const tagIds = row.tags
            .map((t) => tagMap.get(t.toLowerCase()))
            .filter((id): id is string => !!id);

          if (dupe) {
            if (mode === "skip") {
              skipped++;
              continue;
            }
            await tx.company.update({
              where: { id: dupe.id },
              data: {
                industry: row.industry,
                website: row.website,
                phone: row.phone,
                address: row.address,
                status: row.status,
                notes: row.notes,
                tags:
                  tagIds.length > 0
                    ? { connect: tagIds.map((id) => ({ id })) }
                    : undefined,
              },
            });
            updated++;
          } else {
            const created = await tx.company.create({
              data: {
                userId,
                name: row.name,
                industry: row.industry,
                website: row.website,
                phone: row.phone,
                address: row.address,
                status: row.status,
                notes: row.notes,
                tags:
                  tagIds.length > 0
                    ? { connect: tagIds.map((id) => ({ id })) }
                    : undefined,
              },
              select: { id: true, name: true },
            });
            existingByLower.set(created.name.trim().toLowerCase(), created);
            inserted++;
          }
        }
      });
    } catch (e) {
      failed += batch.length;
      console.error("Batch failed:", e);
    }
  }

  revalidatePath("/companies");
  revalidatePath("/settings");
  return { ok: true, data: { inserted, updated, skipped, failed } };
}

export async function commitContactImport(input: {
  rows: ContactImportRow[];
  mode: DuplicateMode;
}): Promise<ActionResult<ImportResult>> {
  const userId = await getCurrentUserId();
  const { rows, mode } = input;

  if (!Array.isArray(rows) || rows.length === 0) {
    return { ok: false, message: "Không có dòng nào để import" };
  }
  if (rows.length > 5000) {
    return { ok: false, message: "Tối đa 5000 dòng cho mỗi lần import" };
  }
  if (mode !== "skip" && mode !== "update") {
    return { ok: false, message: "Mode không hợp lệ" };
  }

  let inserted = 0;
  let updated = 0;
  let skipped = 0;
  let failed = 0;
  const touchedCompanyIds = new Set<string>();

  for (let start = 0; start < rows.length; start += BATCH_SIZE) {
    const batch = rows.slice(start, start + BATCH_SIZE);
    const allTagNames = batch.flatMap((r) => r.tags);

    try {
      await prisma.$transaction(async (tx) => {
        const tagMap = await resolveTagIds(tx, userId, allTagNames);
        const allCompanies = await tx.company.findMany({
          where: { userId },
          select: { id: true, name: true },
        });
        const companyByLower = new Map(
          allCompanies.map((c) => [c.name.trim().toLowerCase(), c])
        );

        const existingContacts = await tx.contact.findMany({
          where: { userId },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            companyLinks: {
              where: { isPrimary: true },
              take: 1,
              select: { company: { select: { name: true } } },
            },
          },
        });
        const byEmail = new Map<string, (typeof existingContacts)[number]>();
        const byIdentity = new Map<string, (typeof existingContacts)[number]>();
        for (const c of existingContacts) {
          if (c.email) {
            byEmail.set(c.email.trim().toLowerCase(), c);
          }
          const company =
            c.companyLinks[0]?.company.name.trim().toLowerCase() ?? "";
          byIdentity.set(
            `${c.firstName.trim().toLowerCase()}|${c.lastName.trim().toLowerCase()}|${company}`,
            c
          );
        }

        for (const row of batch) {
          let primaryCompanyId: string | null = null;
          if (row.primaryCompanyName) {
            const found = companyByLower.get(
              row.primaryCompanyName.trim().toLowerCase()
            );
            if (!found) {
              failed++;
              continue;
            }
            primaryCompanyId = found.id;
          }

          const tagIds = row.tags
            .map((t) => tagMap.get(t.toLowerCase()))
            .filter((id): id is string => !!id);

          const emailKey = row.email?.trim().toLowerCase();
          const identityKey = `${row.firstName.trim().toLowerCase()}|${row.lastName.trim().toLowerCase()}|${(row.primaryCompanyName ?? "").trim().toLowerCase()}`;

          let dupe: (typeof existingContacts)[number] | undefined;
          if (emailKey) dupe = byEmail.get(emailKey);
          if (!dupe) dupe = byIdentity.get(identityKey);

          const birthday = row.birthday
            ? new Date(`${row.birthday}T00:00:00.000Z`)
            : null;
          const birthdayValid =
            birthday !== null && !Number.isNaN(birthday.getTime());

          if (dupe) {
            if (mode === "skip") {
              skipped++;
              continue;
            }
            await tx.contact.update({
              where: { id: dupe.id },
              data: {
                firstName: row.firstName,
                lastName: row.lastName,
                title: row.title,
                decisionRole: row.decisionRole,
                email: row.email,
                phone: row.phone,
                linkedinUrl: row.linkedinUrl,
                birthday: birthdayValid ? birthday : null,
                notes: row.notes,
                tags:
                  tagIds.length > 0
                    ? { connect: tagIds.map((id) => ({ id })) }
                    : undefined,
              },
            });

            if (primaryCompanyId) {
              await tx.contactCompany.updateMany({
                where: { contactId: dupe.id },
                data: { isPrimary: false },
              });
              await tx.contactCompany.upsert({
                where: {
                  contactId_companyId: {
                    contactId: dupe.id,
                    companyId: primaryCompanyId,
                  },
                },
                create: {
                  contactId: dupe.id,
                  companyId: primaryCompanyId,
                  isPrimary: true,
                },
                update: { isPrimary: true },
              });
              touchedCompanyIds.add(primaryCompanyId);
            }
            updated++;
          } else {
            const created = await tx.contact.create({
              data: {
                userId,
                firstName: row.firstName,
                lastName: row.lastName,
                title: row.title,
                decisionRole: row.decisionRole,
                email: row.email,
                phone: row.phone,
                linkedinUrl: row.linkedinUrl,
                birthday: birthdayValid ? birthday : null,
                notes: row.notes,
                tags:
                  tagIds.length > 0
                    ? { connect: tagIds.map((id) => ({ id })) }
                    : undefined,
                companyLinks: primaryCompanyId
                  ? {
                      create: [
                        {
                          companyId: primaryCompanyId,
                          isPrimary: true,
                        },
                      ],
                    }
                  : undefined,
              },
              select: { id: true, email: true, firstName: true, lastName: true },
            });
            if (primaryCompanyId) touchedCompanyIds.add(primaryCompanyId);

            if (created.email) {
              byEmail.set(created.email.trim().toLowerCase(), {
                id: created.id,
                firstName: created.firstName,
                lastName: created.lastName,
                email: created.email,
                companyLinks: primaryCompanyId
                  ? [
                      {
                        company: {
                          name:
                            allCompanies.find((c) => c.id === primaryCompanyId)
                              ?.name ?? "",
                        },
                      },
                    ]
                  : [],
              });
            }
            byIdentity.set(identityKey, {
              id: created.id,
              firstName: created.firstName,
              lastName: created.lastName,
              email: created.email,
              companyLinks: primaryCompanyId
                ? [
                    {
                      company: {
                        name:
                          allCompanies.find((c) => c.id === primaryCompanyId)
                            ?.name ?? "",
                      },
                    },
                  ]
                : [],
            });
            inserted++;
          }
        }
      });
    } catch (e) {
      failed += batch.length;
      console.error("Batch failed:", e);
    }
  }

  revalidatePath("/contacts");
  revalidatePath("/settings");
  for (const cid of touchedCompanyIds) {
    revalidatePath(`/companies/${cid}`);
  }

  return { ok: true, data: { inserted, updated, skipped, failed } };
}
