/**
 * F13 §3.1 + §3.2 — parseCompanyCsv & parseContactCsv
 */
import { describe, it, expect } from "vitest";
import { parseCompanyCsv, parseContactCsv } from "@/lib/csv/parse";
import {
  COMPANY_CSV_VALID,
  COMPANY_CSV_WITH_ERRORS,
  COMPANY_CSV_DUPLICATE_IN_FILE,
  COMPANY_CSV_VIETNAMESE_STATUS,
  COMPANY_CSV_BAD_HEADER,
  COMPANY_CSV_BOM,
  CONTACT_CSV_VALID,
  CONTACT_CSV_WITH_ERRORS,
  CONTACT_CSV_DUPLICATE_EMAIL,
  CONTACT_CSV_VIETNAMESE_ROLE,
  CONTACT_CSV_MISSING_COMPANY,
} from "@/tests/helpers/csv-fixtures";

describe("parseCompanyCsv", () => {
  it("parses a valid file: 3 rows, all data populated, no errors", () => {
    const r = parseCompanyCsv(COMPANY_CSV_VALID);
    expect(r.fileErrors).toEqual([]);
    expect(r.rows).toHaveLength(3);
    for (const row of r.rows) {
      expect(row.errors).toEqual([]);
      expect(row.data).not.toBeNull();
    }
    expect(r.rows[0]!.data!.name).toBe("ABC Corp");
    expect(r.rows[0]!.data!.tags).toEqual(["VIP", "Lead 2026"]);
    expect(r.rows[1]!.data!.status).toBe("PROSPECT");
    expect(r.rows[2]!.data!.status).toBe("DORMANT");
  });

  it("rowNumber matches CSV line (header is line 1, data starts at 2)", () => {
    const r = parseCompanyCsv(COMPANY_CSV_VALID);
    expect(r.rows.map((x) => x.rowNumber)).toEqual([2, 3, 4]);
  });

  it("flags every error row: missing name, invalid website, invalid status", () => {
    const r = parseCompanyCsv(COMPANY_CSV_WITH_ERRORS);
    expect(r.rows).toHaveLength(3);
    // every row should have ≥1 error and data === null per TEST_PLAN §3.1
    for (const row of r.rows) {
      expect(row.errors.length).toBeGreaterThan(0);
      expect(row.data).toBeNull();
    }
    // row 2: missing name
    expect(r.rows[0]!.errors.some((e) => /name/i.test(e))).toBe(true);
    // row 3: invalid website
    expect(r.rows[1]!.errors.some((e) => /url|website/i.test(e))).toBe(true);
    // row 4: invalid status "Active!"
    expect(r.rows[2]!.errors.some((e) => /status/i.test(e))).toBe(true);
  });

  it("detects in-file duplicate name (case-insensitive) and points back to first row", () => {
    const r = parseCompanyCsv(COMPANY_CSV_DUPLICATE_IN_FILE);
    expect(r.rows[0]!.data).not.toBeNull(); // ABC Corp on row 2
    expect(r.rows[1]!.data).toBeNull(); // abc corp on row 3 — duplicate
    expect(r.rows[1]!.errors.some((e) => /trùng với dòng 2/.test(e))).toBe(
      true
    );
    expect(r.rows[2]!.data).not.toBeNull(); // DEF JSC fine
  });

  it("normalizes Vietnamese status variants", () => {
    const r = parseCompanyCsv(COMPANY_CSV_VIETNAMESE_STATUS);
    expect(r.rows.map((x) => x.data?.status)).toEqual([
      "ACTIVE",
      "PROSPECT",
      "DORMANT",
      "LOST",
    ]);
    for (const row of r.rows) {
      expect(row.errors).toEqual([]);
    }
  });

  it("reports unknown header columns as fileErrors", () => {
    const r = parseCompanyCsv(COMPANY_CSV_BAD_HEADER);
    // headers Name/Industry/Status etc. are accepted case-insensitively;
    // only "Web" is unknown.
    expect(r.fileErrors.some((e) => /Web/.test(e))).toBe(true);
    // The single data row should still parse OK because required `name` is present.
    expect(r.rows[0]!.data).not.toBeNull();
  });

  it("strips UTF-8 BOM from first header so 'name' is recognised", () => {
    const r = parseCompanyCsv(COMPANY_CSV_BOM);
    expect(r.headers[0]).toBe("name");
    expect(
      r.fileErrors.some((e) => /Thiếu cột bắt buộc/.test(e))
    ).toBe(false);
    expect(r.rows[0]!.data?.name).toBe("ABC Corp");
  });

  it("handles header-only CSV (no data rows)", () => {
    const r = parseCompanyCsv(
      "name,industry,website,phone,address,status,notes,tags\n"
    );
    expect(r.rows).toEqual([]);
    expect(r.fileErrors).toEqual([]);
  });

  it("flags missing 'name' column in fileErrors", () => {
    const r = parseCompanyCsv(
      "industry,website,phone,address,status,notes,tags\nFinTech,,,,,,\n"
    );
    expect(
      r.fileErrors.some((e) => /Thiếu cột bắt buộc.*name/.test(e))
    ).toBe(true);
  });
});

describe("parseContactCsv", () => {
  it("parses a valid contact file: 3 rows, all data populated, no errors", () => {
    const r = parseContactCsv(CONTACT_CSV_VALID);
    expect(r.fileErrors).toEqual([]);
    expect(r.rows).toHaveLength(3);
    for (const row of r.rows) {
      expect(row.errors).toEqual([]);
      expect(row.data).not.toBeNull();
    }
    expect(r.rows[0]!.data!.firstName).toBe("Văn A");
    expect(r.rows[0]!.data!.decisionRole).toBe("DECISION_MAKER");
    expect(r.rows[0]!.data!.primaryCompanyName).toBe("ABC Corp");
    expect(r.rows[2]!.data!.decisionRole).toBeUndefined();
  });

  it("flags missing firstName/lastName, invalid role, invalid email, bad birthday", () => {
    const r = parseContactCsv(CONTACT_CSV_WITH_ERRORS);
    expect(r.rows).toHaveLength(5);
    // row 2: missing firstName
    expect(r.rows[0]!.data).toBeNull();
    expect(r.rows[0]!.errors.length).toBeGreaterThan(0);
    // row 3: missing lastName
    expect(r.rows[1]!.data).toBeNull();
    // row 4: INVALID_ROLE
    expect(r.rows[2]!.data).toBeNull();
    expect(
      r.rows[2]!.errors.some((e) => /decisionRole/.test(e))
    ).toBe(true);
    // row 5: not-an-email
    expect(r.rows[3]!.data).toBeNull();
    expect(r.rows[3]!.errors.some((e) => /email/i.test(e))).toBe(true);
    // row 6: birthday 2025-13-99
    expect(r.rows[4]!.data).toBeNull();
    expect(r.rows[4]!.errors.some((e) => /birthday|ngày/i.test(e))).toBe(
      true
    );
  });

  it("detects in-file duplicate email (case-insensitive)", () => {
    const r = parseContactCsv(CONTACT_CSV_DUPLICATE_EMAIL);
    expect(r.rows[0]!.data).not.toBeNull();
    expect(r.rows[1]!.data).toBeNull();
    expect(
      r.rows[1]!.errors.some((e) => /email trùng với dòng 2/.test(e))
    ).toBe(true);
  });

  it("normalizes Vietnamese decisionRole variants", () => {
    const r = parseContactCsv(CONTACT_CSV_VIETNAMESE_ROLE);
    expect(r.rows.map((x) => x.data?.decisionRole)).toEqual([
      "DECISION_MAKER",
      "INFLUENCER",
      "GATEKEEPER",
    ]);
    for (const row of r.rows) {
      expect(row.errors).toEqual([]);
    }
  });

  it("preserves primaryCompanyName even if the company doesn't yet exist (validation is parser-agnostic)", () => {
    const r = parseContactCsv(CONTACT_CSV_MISSING_COMPANY);
    expect(r.rows[0]!.errors).toEqual([]);
    expect(r.rows[0]!.data?.primaryCompanyName).toBe("Doesnotexistcompany");
  });

  it("detects identity duplicate (firstName+lastName+primaryCompanyName) when no email", () => {
    const csv = `firstName,lastName,title,decisionRole,email,phone,linkedinUrl,birthday,notes,tags,primaryCompanyName
Văn A,Nguyễn,,,,,,,,,ABC Corp
Văn A,Nguyễn,,,,,,,,,ABC Corp
`;
    const r = parseContactCsv(csv);
    expect(r.rows[0]!.data).not.toBeNull();
    expect(r.rows[1]!.data).toBeNull();
    expect(
      r.rows[1]!.errors.some((e) => /trùng với dòng 2/.test(e))
    ).toBe(true);
  });
});
