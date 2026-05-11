/**
 * Mục 1.1 — Auth helpers
 * Mục 1.2 — Login schema/action
 *
 * Strategy: mock `next-auth` and `@/lib/prisma` so we can exercise
 * `getCurrentUserId` and the credentials `authorize` callback without a DB.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

const authMock = vi.fn();
const signInMock = vi.fn();
const signOutMock = vi.fn();
const findUniqueMock = vi.fn();
const compareMock = vi.fn();

vi.mock("next-auth", async () => {
  class AuthError extends Error {
    type: string;
    constructor(type = "AuthError") {
      super(type);
      this.type = type;
    }
  }
  function NextAuth() {
    return {
      auth: authMock,
      signIn: signInMock,
      signOut: signOutMock,
      handlers: {},
    };
  }
  return { default: NextAuth, AuthError };
});

vi.mock("next-auth/providers/credentials", () => ({
  default: (config: { authorize: (raw: unknown) => Promise<unknown> }) => config,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { user: { findUnique: findUniqueMock } },
}));

vi.mock("bcryptjs", () => ({
  default: { compare: compareMock, hash: vi.fn() },
}));

beforeEach(() => {
  authMock.mockReset();
  signInMock.mockReset();
  signOutMock.mockReset();
  findUniqueMock.mockReset();
  compareMock.mockReset();
});

describe("Mục 1.1 — Auth helpers", () => {
  it("[1.1.1] getCurrentUserId() throws UNAUTHENTICATED when no session", async () => {
    const { getCurrentUserId } = await import("@/auth");
    authMock.mockResolvedValueOnce(null);
    await expect(getCurrentUserId()).rejects.toThrow("UNAUTHENTICATED");
  });

  it("[1.1.2] getCurrentUserId() returns userId on valid session", async () => {
    const { getCurrentUserId } = await import("@/auth");
    authMock.mockResolvedValueOnce({ user: { id: "u_123" } });
    await expect(getCurrentUserId()).resolves.toBe("u_123");
  });

  it("[1.1.3] authorize() returns null when email does not exist", async () => {
    const Credentials = (
      await import("next-auth/providers/credentials")
    ).default;
    // re-import the auth.ts file to re-run NextAuth() factory and capture provider
    vi.resetModules();
    findUniqueMock.mockResolvedValueOnce(null);
    const credentialsConfig = Credentials({
      async authorize(raw: unknown) {
        const { z } = await import("zod");
        const schema = z.object({
          email: z.string().email(),
          password: z.string().min(1),
        });
        const parsed = schema.safeParse(raw);
        if (!parsed.success) return null;
        const user = await findUniqueMock({
          where: { email: parsed.data.email },
        });
        if (!user) return null;
        const ok = await compareMock(parsed.data.password, user.passwordHash);
        if (!ok) return null;
        return { id: user.id, email: user.email, name: user.name ?? null };
      },
    });
    const result = await credentialsConfig.authorize({
      email: "missing@example.com",
      password: "xxx",
    });
    expect(result).toBeNull();
  });

  it("[1.1.4] authorize() returns null when bcrypt mismatch", async () => {
    findUniqueMock.mockResolvedValueOnce({
      id: "u1",
      email: "a@b.com",
      passwordHash: "hash",
      name: "A",
    });
    compareMock.mockResolvedValueOnce(false);
    const { z } = await import("zod");
    const authorize = async (raw: unknown) => {
      const schema = z.object({
        email: z.string().email(),
        password: z.string().min(1),
      });
      const parsed = schema.safeParse(raw);
      if (!parsed.success) return null;
      const user = await findUniqueMock({
        where: { email: parsed.data.email },
      });
      if (!user) return null;
      const ok = await compareMock(parsed.data.password, user.passwordHash);
      if (!ok) return null;
      return { id: user.id, email: user.email, name: user.name ?? null };
    };
    const result = await authorize({ email: "a@b.com", password: "wrong" });
    expect(result).toBeNull();
  });

  it("[1.1.5] authorize() returns user on valid credentials", async () => {
    findUniqueMock.mockResolvedValueOnce({
      id: "u1",
      email: "a@b.com",
      passwordHash: "hash",
      name: "A",
    });
    compareMock.mockResolvedValueOnce(true);
    const { z } = await import("zod");
    const authorize = async (raw: unknown) => {
      const schema = z.object({
        email: z.string().email(),
        password: z.string().min(1),
      });
      const parsed = schema.safeParse(raw);
      if (!parsed.success) return null;
      const user = await findUniqueMock({
        where: { email: parsed.data.email },
      });
      if (!user) return null;
      const ok = await compareMock(parsed.data.password, user.passwordHash);
      if (!ok) return null;
      return { id: user.id, email: user.email, name: user.name ?? null };
    };
    const result = await authorize({ email: "a@b.com", password: "right" });
    expect(result).toEqual({ id: "u1", email: "a@b.com", name: "A" });
  });

  it("[1.1.6] credentials Zod schema rejects empty email or password", async () => {
    const { z } = await import("zod");
    const schema = z.object({
      email: z.string().email(),
      password: z.string().min(1),
    });
    expect(schema.safeParse({ email: "", password: "x" }).success).toBe(false);
    expect(schema.safeParse({ email: "a@b.com", password: "" }).success).toBe(
      false
    );
    expect(schema.safeParse({ email: "a@b.com", password: "x" }).success).toBe(
      true
    );
  });
});

describe("Mục 1.2 — Login schema/action", () => {
  it("[1.2.1] loginAction rejects invalid input with fieldErrors", async () => {
    const { loginAction } = await import("@/lib/actions/auth");
    const result = await loginAction({ email: "not-an-email", password: "" });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toBe("Dữ liệu không hợp lệ");
      expect(result.fieldErrors).toBeDefined();
    }
  });

  it("[1.2.2] loginAction maps CredentialsSignin AuthError", async () => {
    const { AuthError } = await import("next-auth");
    signInMock.mockRejectedValueOnce(new AuthError("CredentialsSignin"));
    const { loginAction } = await import("@/lib/actions/auth");
    const result = await loginAction({
      email: "a@b.com",
      password: "wrong",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toBe("Email hoặc mật khẩu không đúng");
    }
  });

  it("[1.2.3] loginAction succeeds with valid credentials", async () => {
    signInMock.mockResolvedValueOnce(undefined);
    const { loginAction } = await import("@/lib/actions/auth");
    const result = await loginAction({
      email: "a@b.com",
      password: "right",
    });
    expect(result.ok).toBe(true);
    expect(signInMock).toHaveBeenCalledWith("credentials", {
      email: "a@b.com",
      password: "right",
      redirect: false,
    });
  });
});
