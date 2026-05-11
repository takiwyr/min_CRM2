/**
 * F13 §3.3 — Schemas, normalizers, splitTags
 */
import { describe, it, expect } from "vitest";
import {
  CompanyImportRowSchema,
  ContactImportRowSchema,
  normalizeStatus,
  normalizeDecisionRole,
  splitTags,
} from "@/lib/schemas/import";

describe("splitTags", () => {
  it("splits on ; and ,", () => {
    expect(splitTags("VIP;Lead 2026")).toEqual(["VIP", "Lead 2026"]);
    expect(splitTags("a,b,c")).toEqual(["a", "b", "c"]);
  });

  it("trims and filters empty entries", () => {
    expect(splitTags("a,,b;;c")).toEqual(["a", "b", "c"]);
    expect(splitTags("  x ; y  ")).toEqual(["x", "y"]);
  });

  it("returns [] for nullish/empty", () => {
    expect(splitTags(undefined)).toEqual([]);
    expect(splitTags("")).toEqual([]);
    expect(splitTags("   ")).toEqual([]);
  });
});

describe("normalizeStatus", () => {
  it("maps Vietnamese variants to enum", () => {
    expect(normalizeStatus("Hoạt động")).toBe("ACTIVE");
    expect(normalizeStatus("hoat dong")).toBe("ACTIVE");
    expect(normalizeStatus("Tiềm năng")).toBe("PROSPECT");
    expect(normalizeStatus("ngủ đông")).toBe("DORMANT");
    expect(normalizeStatus("Đã mất")).toBe("LOST");
  });

  it("accepts canonical enum values case-insensitively", () => {
    expect(normalizeStatus("ACTIVE")).toBe("ACTIVE");
    expect(normalizeStatus("active")).toBe("ACTIVE");
    expect(normalizeStatus("Prospect")).toBe("PROSPECT");
  });

  it("returns undefined for unknown / empty", () => {
    expect(normalizeStatus("foobar")).toBeUndefined();
    expect(normalizeStatus("")).toBeUndefined();
    expect(normalizeStatus(undefined)).toBeUndefined();
  });
});

describe("normalizeDecisionRole", () => {
  it("maps Vietnamese variants to enum", () => {
    expect(normalizeDecisionRole("Người quyết định")).toBe("DECISION_MAKER");
    expect(normalizeDecisionRole("nguoi quyet dinh")).toBe("DECISION_MAKER");
    expect(normalizeDecisionRole("Người ảnh hưởng")).toBe("INFLUENCER");
    expect(normalizeDecisionRole("Gác cổng")).toBe("GATEKEEPER");
    expect(normalizeDecisionRole("gac cong")).toBe("GATEKEEPER");
    expect(normalizeDecisionRole("Người dùng")).toBe("USER");
  });

  it("accepts canonical enum values case-insensitively", () => {
    expect(normalizeDecisionRole("DECISION_MAKER")).toBe("DECISION_MAKER");
    expect(normalizeDecisionRole("decision_maker")).toBe("DECISION_MAKER");
    expect(normalizeDecisionRole("decision maker")).toBe("DECISION_MAKER");
    expect(normalizeDecisionRole("CHAMPION")).toBe("CHAMPION");
  });

  it("returns undefined for unknown / empty", () => {
    expect(normalizeDecisionRole("admin")).toBeUndefined();
    expect(normalizeDecisionRole("")).toBeUndefined();
    expect(normalizeDecisionRole(undefined)).toBeUndefined();
  });
});

describe("CompanyImportRowSchema", () => {
  it("applies defaults for status and tags", () => {
    const parsed = CompanyImportRowSchema.parse({ name: "X" });
    expect(parsed.status).toBe("ACTIVE");
    expect(parsed.tags).toEqual([]);
  });

  it("rejects empty name", () => {
    const r = CompanyImportRowSchema.safeParse({ name: "" });
    expect(r.success).toBe(false);
  });

  it("rejects invalid website URL", () => {
    const r = CompanyImportRowSchema.safeParse({
      name: "X",
      website: "not-a-url",
    });
    expect(r.success).toBe(false);
  });

  it("accepts empty website (transformed to undefined)", () => {
    const r = CompanyImportRowSchema.parse({ name: "X", website: "" });
    expect(r.website).toBeUndefined();
  });
});

describe("ContactImportRowSchema", () => {
  it("requires firstName and lastName", () => {
    expect(
      ContactImportRowSchema.safeParse({ firstName: "", lastName: "Y" }).success
    ).toBe(false);
    expect(
      ContactImportRowSchema.safeParse({ firstName: "X", lastName: "" }).success
    ).toBe(false);
    expect(
      ContactImportRowSchema.safeParse({ firstName: "X", lastName: "Y" }).success
    ).toBe(true);
  });

  it("rejects invalid email", () => {
    const r = ContactImportRowSchema.safeParse({
      firstName: "A",
      lastName: "B",
      email: "abc",
    });
    expect(r.success).toBe(false);
  });

  it("accepts empty email (transformed to undefined)", () => {
    const r = ContactImportRowSchema.parse({
      firstName: "A",
      lastName: "B",
      email: "",
    });
    expect(r.email).toBeUndefined();
  });

  it("rejects invalid birthday format", () => {
    const r = ContactImportRowSchema.safeParse({
      firstName: "A",
      lastName: "B",
      birthday: "2025-13-99",
    });
    expect(r.success).toBe(false);
  });

  it("accepts empty birthday", () => {
    const r = ContactImportRowSchema.parse({
      firstName: "A",
      lastName: "B",
      birthday: "",
    });
    expect(r.birthday).toBeUndefined();
  });

  it("requires decisionRole to be enum (or undefined)", () => {
    const r = ContactImportRowSchema.safeParse({
      firstName: "A",
      lastName: "B",
      decisionRole: "INVALID_ROLE",
    });
    expect(r.success).toBe(false);
  });
});
