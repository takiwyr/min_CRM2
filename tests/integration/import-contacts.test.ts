/**
 * F13 §4.2 — commitContactImport against real Postgres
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

import { commitContactImport } from "@/lib/actions/import";
import type { ContactImportRow } from "@/lib/schemas/import";
import { getTestPrisma, resetDb, disconnectDb } from "@/tests/helpers/db";

const prisma = getTestPrisma();

async function makeUserInDb(suffix: string) {
  return prisma.user.create({
    data: {
      email: `import-c-${suffix}@test.local`,
      name: `Tester ${suffix}`,
      passwordHash: await bcrypt.hash("test1234", 4),
    },
  });
}

function row(
  partial: Partial<ContactImportRow> & { firstName: string; lastName: string }
): ContactImportRow {
  return {
    firstName: partial.firstName,
    lastName: partial.lastName,
    title: partial.title,
    decisionRole: partial.decisionRole,
    email: partial.email,
    phone: partial.phone,
    linkedinUrl: partial.linkedinUrl,
    birthday: partial.birthday,
    notes: partial.notes,
    tags: partial.tags ?? [],
    primaryCompanyName: partial.primaryCompanyName,
  };
}

describe("commitContactImport (integration)", () => {
  let userId: string;
  let acmeId: string;

  beforeAll(async () => {
    await resetDb();
    const user = await makeUserInDb("contacts");
    userId = user.id;
    getCurrentUserIdMock.mockResolvedValue(userId);

    const acme = await prisma.company.create({
      data: { userId, name: "Acme Co", status: "ACTIVE" },
    });
    acmeId = acme.id;
  });

  beforeEach(() => {
    revalidatePathMock.mockClear();
  });

  afterAll(async () => {
    await disconnectDb();
  });

  it("insert: creates contacts and links primary company by name", async () => {
    await prisma.contactCompany.deleteMany();
    await prisma.contact.deleteMany({ where: { userId } });

    const result = await commitContactImport({
      rows: [
        row({
          firstName: "Văn A",
          lastName: "Nguyễn",
          email: "a@example.com",
          primaryCompanyName: "Acme Co",
        }),
        row({
          firstName: "Thị B",
          lastName: "Trần",
          email: "b@example.com",
        }),
      ],
      mode: "skip",
    });

    expect(result.ok && result.data).toEqual({
      inserted: 2,
      updated: 0,
      skipped: 0,
      failed: 0,
    });

    const a = await prisma.contact.findFirst({
      where: { userId, email: "a@example.com" },
      include: { companyLinks: true },
    });
    expect(a!.firstName).toBe("Văn A");
    expect(a!.companyLinks).toHaveLength(1);
    expect(a!.companyLinks[0]!.companyId).toBe(acmeId);
    expect(a!.companyLinks[0]!.isPrimary).toBe(true);

    const b = await prisma.contact.findFirst({
      where: { userId, email: "b@example.com" },
      include: { companyLinks: true },
    });
    expect(b!.companyLinks).toHaveLength(0);

    expect(revalidatePathMock).toHaveBeenCalledWith("/contacts");
    expect(revalidatePathMock).toHaveBeenCalledWith("/settings");
    expect(revalidatePathMock).toHaveBeenCalledWith(`/companies/${acmeId}`);
  });

  it("missing primaryCompanyName increments failed counter (no auto-create)", async () => {
    await prisma.contactCompany.deleteMany();
    await prisma.contact.deleteMany({ where: { userId } });

    const result = await commitContactImport({
      rows: [
        row({
          firstName: "Văn C",
          lastName: "Lê",
          email: "c@example.com",
          primaryCompanyName: "Doesnotexistcompany",
        }),
        row({
          firstName: "Thị D",
          lastName: "Phạm",
          email: "d@example.com",
          primaryCompanyName: "Acme Co",
        }),
      ],
      mode: "skip",
    });

    expect(result.ok && result.data).toEqual({
      inserted: 1,
      updated: 0,
      skipped: 0,
      failed: 1,
    });

    const all = await prisma.contact.findMany({ where: { userId } });
    expect(all).toHaveLength(1);
    expect(all[0]!.email).toBe("d@example.com");

    const orphan = await prisma.company.findFirst({
      where: { userId, name: "Doesnotexistcompany" },
    });
    expect(orphan).toBeNull();
  });

  it("email duplicate: skip vs update", async () => {
    await prisma.contactCompany.deleteMany();
    await prisma.contact.deleteMany({ where: { userId } });

    await prisma.contact.create({
      data: {
        userId,
        firstName: "Old",
        lastName: "Name",
        email: "dup@example.com",
        title: "OldTitle",
      },
    });

    const skipResult = await commitContactImport({
      rows: [
        row({
          firstName: "New",
          lastName: "Name",
          email: "dup@example.com",
          title: "NewTitle",
        }),
      ],
      mode: "skip",
    });
    expect(skipResult.ok && skipResult.data).toEqual({
      inserted: 0,
      updated: 0,
      skipped: 1,
      failed: 0,
    });
    const stillOld = await prisma.contact.findFirst({
      where: { userId, email: "dup@example.com" },
    });
    expect(stillOld!.firstName).toBe("Old");
    expect(stillOld!.title).toBe("OldTitle");

    const updateResult = await commitContactImport({
      rows: [
        row({
          firstName: "New",
          lastName: "Name",
          email: "dup@example.com",
          title: "NewTitle",
          decisionRole: "DECISION_MAKER",
        }),
      ],
      mode: "update",
    });
    expect(updateResult.ok && updateResult.data).toEqual({
      inserted: 0,
      updated: 1,
      skipped: 0,
      failed: 0,
    });
    const updated = await prisma.contact.findFirst({
      where: { userId, email: "dup@example.com" },
    });
    expect(updated!.firstName).toBe("New");
    expect(updated!.title).toBe("NewTitle");
    expect(updated!.decisionRole).toBe("DECISION_MAKER");
  });

  it("tags: creates and reuses (default color #94a3b8)", async () => {
    await prisma.contactCompany.deleteMany();
    await prisma.contact.deleteMany({ where: { userId } });
    await prisma.tag.deleteMany({ where: { userId } });

    await prisma.tag.create({
      data: { userId, name: "Lead", color: "#abcdef" },
    });

    const result = await commitContactImport({
      rows: [
        row({
          firstName: "T",
          lastName: "ag",
          email: "tag@example.com",
          tags: ["Lead", "Newbie"],
        }),
      ],
      mode: "skip",
    });
    expect(result.ok).toBe(true);

    const c = await prisma.contact.findFirst({
      where: { userId, email: "tag@example.com" },
      include: { tags: true },
    });
    expect(c!.tags.map((t) => t.name).sort()).toEqual(["Lead", "Newbie"]);

    const lead = await prisma.tag.findFirst({ where: { userId, name: "Lead" } });
    const newbie = await prisma.tag.findFirst({
      where: { userId, name: "Newbie" },
    });
    expect(lead!.color).toBe("#abcdef");
    expect(newbie!.color).toBe("#94a3b8");
  });

  it("scoping: user A's import does not affect user B's contact with same email", async () => {
    const userB = await makeUserInDb("contacts-b");
    await prisma.contactCompany.deleteMany();
    await prisma.contact.deleteMany();

    await prisma.contact.create({
      data: {
        userId: userB.id,
        firstName: "B",
        lastName: "Owner",
        email: "shared@example.com",
        title: "B-Title",
      },
    });

    getCurrentUserIdMock.mockResolvedValueOnce(userId);
    const result = await commitContactImport({
      rows: [
        row({
          firstName: "A",
          lastName: "Owner",
          email: "shared@example.com",
          title: "A-Title",
        }),
      ],
      mode: "update",
    });
    expect(result.ok && result.data!.inserted).toBe(1);

    const userBContact = await prisma.contact.findFirst({
      where: { userId: userB.id, email: "shared@example.com" },
    });
    expect(userBContact!.title).toBe("B-Title");

    const userAContact = await prisma.contact.findFirst({
      where: { userId, email: "shared@example.com" },
    });
    expect(userAContact!.title).toBe("A-Title");

    getCurrentUserIdMock.mockResolvedValue(userId);
  });

  it("identity dedup (firstName+lastName+primaryCompanyName) when no email", async () => {
    await prisma.contactCompany.deleteMany();
    await prisma.contact.deleteMany({ where: { userId } });

    const created = await prisma.contact.create({
      data: {
        userId,
        firstName: "Văn",
        lastName: "Khoa",
      },
    });
    await prisma.contactCompany.create({
      data: {
        contactId: created.id,
        companyId: acmeId,
        isPrimary: true,
      },
    });

    const result = await commitContactImport({
      rows: [
        row({
          firstName: "Văn",
          lastName: "Khoa",
          primaryCompanyName: "Acme Co",
          title: "Updated",
        }),
      ],
      mode: "update",
    });
    expect(result.ok && result.data).toEqual({
      inserted: 0,
      updated: 1,
      skipped: 0,
      failed: 0,
    });

    const after = await prisma.contact.findFirst({
      where: { userId, firstName: "Văn", lastName: "Khoa" },
    });
    expect(after!.title).toBe("Updated");
  });

  it("rejects empty rows and oversize", async () => {
    const empty = await commitContactImport({ rows: [], mode: "skip" });
    expect(empty.ok).toBe(false);

    const tooMany = await commitContactImport({
      rows: Array.from({ length: 5001 }, (_, i) =>
        row({ firstName: `A${i}`, lastName: `B${i}` })
      ),
      mode: "skip",
    });
    expect(tooMany.ok).toBe(false);
  });
});
