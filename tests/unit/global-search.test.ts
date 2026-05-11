/**
 * Mục 2.2 — globalSearch
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

const findManyCompany = vi.fn();
const findManyContact = vi.fn();
const findManyInteraction = vi.fn();
const authMock = vi.fn();

vi.mock("server-only", () => ({}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    company: { findMany: findManyCompany },
    contact: { findMany: findManyContact },
    interaction: { findMany: findManyInteraction },
  },
}));

vi.mock("@/auth", () => ({
  auth: authMock,
  getCurrentUserId: async () => {
    const session = await authMock();
    if (!session?.user?.id) throw new Error("UNAUTHENTICATED");
    return session.user.id;
  },
}));

beforeEach(() => {
  findManyCompany.mockReset();
  findManyContact.mockReset();
  findManyInteraction.mockReset();
  authMock.mockReset();
  authMock.mockResolvedValue({ user: { id: "user-A" } });
});

describe("Mục 2.2 — globalSearch", () => {
  it("[2.2.1] globalSearch('') returns 3 empty arrays without DB calls", async () => {
    const { globalSearch } = await import("@/lib/actions/search");
    const result = await globalSearch("");
    expect(result).toEqual({
      companies: [],
      contacts: [],
      interactions: [],
    });
    expect(findManyCompany).not.toHaveBeenCalled();
    expect(findManyContact).not.toHaveBeenCalled();
    expect(findManyInteraction).not.toHaveBeenCalled();
  });

  it("[2.2.2] globalSearch('acme') queries 3 tables with insensitive mode", async () => {
    findManyCompany.mockResolvedValueOnce([
      { id: "c1", name: "Acme", industry: "SaaS", status: "ACTIVE" },
    ]);
    findManyContact.mockResolvedValueOnce([]);
    findManyInteraction.mockResolvedValueOnce([]);
    const { globalSearch } = await import("@/lib/actions/search");
    const result = await globalSearch("acme");
    expect(findManyCompany).toHaveBeenCalledTimes(1);
    expect(findManyContact).toHaveBeenCalledTimes(1);
    expect(findManyInteraction).toHaveBeenCalledTimes(1);

    const companyArgs = findManyCompany.mock.calls[0][0];
    expect(companyArgs.where.OR[0].name.mode).toBe("insensitive");
    expect(companyArgs.where.OR[0].name.contains).toBe("acme");

    expect(result.companies).toHaveLength(1);
    expect(result.companies[0]).toEqual({
      kind: "company",
      id: "c1",
      title: "Acme",
      subtitle: "SaaS · ACTIVE",
    });
  });

  it("[2.2.3] globalSearch scopes by current userId only", async () => {
    findManyCompany.mockResolvedValueOnce([]);
    findManyContact.mockResolvedValueOnce([]);
    findManyInteraction.mockResolvedValueOnce([]);
    authMock.mockResolvedValueOnce({ user: { id: "user-B" } });
    const { globalSearch } = await import("@/lib/actions/search");
    await globalSearch("foo");

    const companyArgs = findManyCompany.mock.calls[0][0];
    const contactArgs = findManyContact.mock.calls[0][0];
    const interactionArgs = findManyInteraction.mock.calls[0][0];
    expect(companyArgs.where.userId).toBe("user-B");
    expect(contactArgs.where.userId).toBe("user-B");
    expect(interactionArgs.where.userId).toBe("user-B");
  });
});
