import { vi } from "vitest";

/**
 * Mock the `@/auth` module's session for a given userId. Use inside `vi.mock`
 * factories or `beforeEach` blocks.
 */
export function mockAuth(userId = "test-user-1") {
  return {
    auth: vi.fn().mockResolvedValue({
      user: { id: userId, email: "test@example.com", name: "Test" },
      expires: new Date(Date.now() + 86400_000).toISOString(),
    }),
    getCurrentUserId: vi.fn().mockResolvedValue(userId),
    signIn: vi.fn(),
    signOut: vi.fn(),
  };
}
