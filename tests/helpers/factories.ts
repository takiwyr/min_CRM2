export function makeUser(overrides: Partial<{ id: string; email: string; name: string }> = {}) {
  return {
    id: overrides.id ?? "clu000000000000000000000",
    email: overrides.email ?? "test@example.com",
    name: overrides.name ?? "Test User",
  };
}

export function makeSession(userId = "clu000000000000000000000") {
  return {
    user: { id: userId, email: "test@example.com", name: "Test User" },
    expires: new Date(Date.now() + 86400_000).toISOString(),
  };
}
