/**
 * Mục 2.3 — Layout protection (`app/(app)/layout.tsx`)
 *
 * We mock `next/navigation`'s `redirect` and `@/auth`'s `auth()` to verify
 * the protected layout's behaviour without rendering React.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

const redirectMock = vi.fn((path: string) => {
  // mimic Next.js redirect by throwing — caller should not proceed.
  throw new Error(`NEXT_REDIRECT:${path}`);
});
const authMock = vi.fn();

vi.mock("next/navigation", () => ({ redirect: redirectMock }));
vi.mock("@/auth", () => ({ auth: authMock }));
vi.mock("@/components/layout/sidebar", () => ({ Sidebar: () => null }));
vi.mock("@/components/layout/top-bar", () => ({ TopBar: () => null }));

beforeEach(() => {
  redirectMock.mockClear();
  authMock.mockReset();
});

describe("Mục 2.3 — Layout protection", () => {
  it("[2.3.1] redirects to /login when no session", async () => {
    authMock.mockResolvedValueOnce(null);
    const { default: AppLayout } = await import("@/app/(app)/layout");
    await expect(
      AppLayout({ children: null as unknown as React.ReactNode })
    ).rejects.toThrow("NEXT_REDIRECT:/login");
    expect(redirectMock).toHaveBeenCalledWith("/login");
  });

  it("[2.3.2] renders children when session exists", async () => {
    authMock.mockResolvedValueOnce({
      user: { id: "u1", email: "a@b.com", name: "A" },
    });
    const { default: AppLayout } = await import("@/app/(app)/layout");
    const result = await AppLayout({
      children: "child" as unknown as React.ReactNode,
    });
    expect(result).toBeDefined();
    expect(redirectMock).not.toHaveBeenCalled();
  });
});
