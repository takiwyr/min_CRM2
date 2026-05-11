/**
 * F13 §4.1 — commitCompanyImport against real Postgres
 */
import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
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

import { commitCompanyImport } from "@/lib/actions/import";
import type { CompanyImportRow } from "@/lib/schemas/import";
import { getTestPrisma, resetDb, disconnectDb } from "@/tests/helpers/db";

const prisma = getTestPrisma();

async function makeUserInDb(suffix: string) {
  const user = await prisma.user.create({
    data: {
      email: `import-${suffix}@test.local`,
      name: `Tester ${suffix}`,
      passwordHash: await bcrypt.hash("test1234", 4),
    },
  });
  return user;
}

function row(
  partial: Partial<CompanyImportRow> & { name: string }
): CompanyImportRow {
  return {
    name: partial.name,
    industry: partial.industry,
    website: partial.website,
    phone: partial.phone,
    address: partial.address,
    status: partial.status ?? "ACTIVE",
    notes: partial.notes,
    tags: partial.tags ?? [],
  };
}

describe("commitCompanyImport (integration)", () => {
  let userId: string;

  beforeAll(async () => {
    await resetDb();
    const user = await makeUserInDb("companies");
    userId = user.id;
    getCurrentUserIdMock.mockResolvedValue(userId);
  });

  beforeEach(() => {
    revalidatePathMock.mockClear();
  });

  afterAll(async () => {
    await disconnectDb();
  });

  it("insert: 3 new rows -> inserted=3, no other counters", async () => {
    await prisma.contactCompany.deleteMany();
    await prisma.contact.deleteMany();
    await prisma.company.deleteMany({ where: { userId } });

    const result = await commitCompanyImport({
      rows: [
        row({ name: "Acme Co", industry: "Tech", status: "ACTIVE" }),
        row({ name: "Beta LLC", status: "PROSPECT" }),
        row({ name: "Gamma JSC", status: "DORMANT" }),
      ],
      mode: "skip",
    });

    expect(result.ok).toBe(true);
    expect(result.ok && result.data).toEqual({
      inserted: 3,
      updated: 0,
      skipped: 0,
      failed: 0,
    });

    const stored = await prisma.company.findMany({ where: { userId } });
    expect(stored).toHaveLength(3);
    const byName = new Map(stored.map((c) => [c.name, c]));
    expect(byName.get("Acme Co")!.status).toBe("ACTIVE");
    expect(byName.get("Beta LLC")!.status).toBe("PROSPECT");
    expect(byName.get("Gamma JSC")!.status).toBe("DORMANT");

    expect(revalidatePathMock).toHaveBeenCalledWith("/companies");
    expect(revalidatePathMock).toHaveBeenCalledWith("/settings");
  });

  it("skip mode: pre-existing dup is left untouched, rest insert", async () => {
    await prisma.contactCompany.deleteMany();
    await prisma.contact.deleteMany();
    await prisma.company.deleteMany({ where: { userId } });

    await prisma.company.create({
      data: {
        userId,
        name: "Acme Co",
        industry: "OldIndustry",
        status: "DORMANT",
      },
    });

    const result = await commitCompanyImport({
      rows: [
        row({ name: "Acme Co", industry: "NewIndustry", status: "ACTIVE" }),
        row({ name: "Beta LLC" }),
        row({ name: "Gamma JSC" }),
      ],
      mode: "skip",
    });

    expect(result.ok && result.data).toEqual({
      inserted: 2,
      updated: 0,
      skipped: 1,
      failed: 0,
    });

    const acme = await prisma.company.findFirst({
      where: { userId, name: "Acme Co" },
    });
    expect(acme!.industry).toBe("OldIndustry");
    expect(acme!.status).toBe("DORMANT");
  });

  it("update mode: dup is overwritten, others insert", async () => {
    await prisma.contactCompany.deleteMany();
    await prisma.contact.deleteMany();
    await prisma.company.deleteMany({ where: { userId } });

    await prisma.company.create({
      data: {
        userId,
        name: "Acme Co",
        industry: "OldIndustry",
        status: "DORMANT",
      },
    });

    const result = await commitCompanyImport({
      rows: [
        row({ name: "Acme Co", industry: "NewIndustry", status: "ACTIVE" }),
        row({ name: "Beta LLC", status: "PROSPECT" }),
      ],
      mode: "update",
    });

    expect(result.ok && result.data).toEqual({
      inserted: 1,
      updated: 1,
      skipped: 0,
      failed: 0,
    });

    const acme = await prisma.company.findFirst({
      where: { userId, name: "Acme Co" },
    });
    expect(acme!.industry).toBe("NewIndustry");
    expect(acme!.status).toBe("ACTIVE");
  });

  it("tags: creates missing tags with default color and reuses existing", async () => {
    await prisma.contactCompany.deleteMany();
    await prisma.contact.deleteMany();
    await prisma.company.deleteMany({ where: { userId } });
    await prisma.tag.deleteMany({ where: { userId } });

    await prisma.tag.create({
      data: { userId, name: "VIP", color: "#ff0000" },
    });

    const result = await commitCompanyImport({
      rows: [row({ name: "TaggyCo", tags: ["VIP", "Lead 2026"] })],
      mode: "skip",
    });
    expect(result.ok).toBe(true);

    const tags = await prisma.tag.findMany({ where: { userId } });
    expect(tags.map((t) => t.name).sort()).toEqual(["Lead 2026", "VIP"]);
    const lead = tags.find((t) => t.name === "Lead 2026")!;
    const vip = tags.find((t) => t.name === "VIP")!;
    // new tag uses default color
    expect(lead.color).toBe("#94a3b8");
    // existing tag's color is NOT overwritten
    expect(vip.color).toBe("#ff0000");

    const co = await prisma.company.findFirst({
      where: { userId, name: "TaggyCo" },
      include: { tags: true },
    });
    expect(co!.tags.map((t) => t.name).sort()).toEqual(["Lead 2026", "VIP"]);
  });

  it("scoping: user A's import does not affect user B's same-named company", async () => {
    const userB = await makeUserInDb("companies-b");
    await prisma.company.deleteMany({ where: { userId: userB.id } });
    await prisma.company.deleteMany({ where: { userId } });

    await prisma.company.create({
      data: {
        userId: userB.id,
        name: "SharedName",
        industry: "B-industry",
      },
    });

    // Run import for userId (user A) — should NOT touch userB's record
    getCurrentUserIdMock.mockResolvedValueOnce(userId);
    const result = await commitCompanyImport({
      rows: [row({ name: "SharedName", industry: "A-industry" })],
      mode: "update",
    });
    expect(result.ok && result.data!.inserted).toBe(1);

    const userBCompany = await prisma.company.findFirst({
      where: { userId: userB.id, name: "SharedName" },
    });
    expect(userBCompany!.industry).toBe("B-industry");

    const userACompany = await prisma.company.findFirst({
      where: { userId, name: "SharedName" },
    });
    expect(userACompany!.industry).toBe("A-industry");

    getCurrentUserIdMock.mockResolvedValue(userId);
  });

  it("rejects empty rows and oversize", async () => {
    const empty = await commitCompanyImport({ rows: [], mode: "skip" });
    expect(empty.ok).toBe(false);

    const tooMany = await commitCompanyImport({
      rows: Array.from({ length: 5001 }, (_, i) => row({ name: `C${i}` })),
      mode: "skip",
    });
    expect(tooMany.ok).toBe(false);
  });
});
