/**
 * F13 §4.3 — previewCompanyCsv & previewContactCsv against real Postgres
 */
import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
  vi,
} from "vitest";
import bcrypt from "bcryptjs";

const { revalidatePathMock, getCurrentUserIdMock } = vi.hoisted(() => ({
  revalidatePathMock: vi.fn(),
  getCurrentUserIdMock: vi.fn<[], Promise<string>>(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: revalidatePathMock,
  unstable_cache: <T,>(fn: T) => fn,
}));

vi.mock("@/auth", () => ({
  getCurrentUserId: () => getCurrentUserIdMock(),
}));

import { previewCompanyCsv, previewContactCsv } from "@/lib/actions/import";
import { getTestPrisma, resetDb, disconnectDb } from "@/tests/helpers/db";
import {
  COMPANY_CSV_VALID,
  COMPANY_CSV_WITH_ERRORS,
  CONTACT_CSV_VALID,
  CONTACT_CSV_MISSING_COMPANY,
} from "@/tests/helpers/csv-fixtures";

const prisma = getTestPrisma();

function makeFormData(name: string, content: string, type = "text/csv") {
  const fd = new FormData();
  const blob = new Blob([content], { type });
  fd.append("file", blob, name);
  return fd;
}

describe("previewCompanyCsv (integration)", () => {
  let userId: string;

  beforeAll(async () => {
    await resetDb();
    const user = await prisma.user.create({
      data: {
        email: "preview-companies@test.local",
        name: "Preview Tester",
        passwordHash: await bcrypt.hash("test1234", 4),
      },
    });
    userId = user.id;
    getCurrentUserIdMock.mockResolvedValue(userId);

    // Pre-existing company so we can test duplicateExisting
    await prisma.company.create({
      data: { userId, name: "ABC Corp", status: "ACTIVE" },
    });
  });

  afterAll(async () => {
    await disconnectDb();
  });

  it("rejects empty file", async () => {
    const fd = makeFormData("empty.csv", "");
    const r = await previewCompanyCsv(fd);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toMatch(/rỗng/i);
  });

  it("rejects file > 2 MB", async () => {
    const big = "x".repeat(2 * 1024 * 1024 + 100);
    const fd = makeFormData("big.csv", big);
    const r = await previewCompanyCsv(fd);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toMatch(/2 MB/);
  });

  it("rejects non-csv extension", async () => {
    const fd = makeFormData("data.xlsx", "name\nABC\n");
    const r = await previewCompanyCsv(fd);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toMatch(/csv/i);
  });

  it("rejects missing file field", async () => {
    const fd = new FormData();
    const r = await previewCompanyCsv(fd);
    expect(r.ok).toBe(false);
  });

  it("computes counts for valid file with one pre-existing duplicate (ABC Corp)", async () => {
    const fd = makeFormData("co.csv", COMPANY_CSV_VALID);
    const r = await previewCompanyCsv(fd);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.totalRows).toBe(3);
    expect(r.data.errorCount).toBe(0);
    expect(r.data.duplicateCount).toBe(1); // ABC Corp pre-exists
    expect(r.data.validCount).toBe(3);
    expect(r.data.fileErrors).toEqual([]);
    const abcRow = r.data.rows.find(
      (row) => row.data?.name.toLowerCase() === "abc corp"
    );
    expect(abcRow?.duplicateExisting).toBe(true);
  });

  it("error rows are surfaced row-by-row with errors and data === null", async () => {
    const fd = makeFormData("err.csv", COMPANY_CSV_WITH_ERRORS);
    const r = await previewCompanyCsv(fd);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.totalRows).toBe(3);
    expect(r.data.errorCount).toBe(3);
    expect(r.data.validCount).toBe(0);
    for (const row of r.data.rows) {
      expect(row.data).toBeNull();
      expect(row.errors.length).toBeGreaterThan(0);
    }
  });
});

describe("previewContactCsv (integration)", () => {
  let userId: string;

  beforeAll(async () => {
    await resetDb();
    const user = await prisma.user.create({
      data: {
        email: "preview-contacts@test.local",
        name: "Preview Tester",
        passwordHash: await bcrypt.hash("test1234", 4),
      },
    });
    userId = user.id;
    getCurrentUserIdMock.mockResolvedValue(userId);

    await prisma.company.createMany({
      data: [
        { userId, name: "ABC Corp", status: "ACTIVE" },
        { userId, name: "XYZ Ltd", status: "ACTIVE" },
      ],
    });
  });

  afterAll(async () => {
    await disconnectDb();
  });

  it("CONTACT_CSV_VALID: 3 valid rows, no errors when companies pre-exist", async () => {
    const fd = makeFormData("ct.csv", CONTACT_CSV_VALID);
    const r = await previewContactCsv(fd);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.totalRows).toBe(3);
    expect(r.data.errorCount).toBe(0);
    expect(r.data.validCount).toBe(3);
    expect(r.data.fileErrors).toEqual([]);
  });

  it("CONTACT_CSV_MISSING_COMPANY: row is flagged with error pointing to missing primaryCompanyName", async () => {
    const fd = makeFormData("ct.csv", CONTACT_CSV_MISSING_COMPANY);
    const r = await previewContactCsv(fd);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.totalRows).toBe(1);
    expect(r.data.errorCount).toBe(1);
    expect(r.data.validCount).toBe(0);
    const row = r.data.rows[0]!;
    expect(row.data).toBeNull();
    expect(
      row.errors.some((e) => /Doesnotexistcompany/.test(e))
    ).toBe(true);
    expect(
      row.errors.some((e) =>
        /chưa tồn tại|import danh sách|tạo thủ công/.test(e)
      )
    ).toBe(true);
  });
});
