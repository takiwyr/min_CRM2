/**
 * Mục 2.1 — Navigation
 */
import { describe, it, expect } from "vitest";
import { NAV_ITEMS } from "@/components/layout/nav-items";

describe("Mục 2.1 — Navigation", () => {
  it("[2.1.1] NAV_ITEMS has correct order per PRD", () => {
    const titles = NAV_ITEMS.map((n) => n.title);
    expect(titles).toEqual([
      "Dashboard",
      "Doanh nghiệp",
      "Liên hệ",
      "Tương tác",
      "Nhắc nhở",
      "Settings",
    ]);
  });

  it("[2.1.2] NAV_ITEMS hrefs map to expected routes", () => {
    const map = Object.fromEntries(NAV_ITEMS.map((n) => [n.title, n.href]));
    expect(map["Dashboard"]).toBe("/");
    expect(map["Doanh nghiệp"]).toBe("/companies");
    expect(map["Liên hệ"]).toBe("/contacts");
    expect(map["Tương tác"]).toBe("/interactions");
    expect(map["Nhắc nhở"]).toBe("/reminders");
    expect(map["Settings"]).toBe("/settings");
  });

  it("[2.1.3] each nav item has an icon component", () => {
    for (const item of NAV_ITEMS) {
      expect(item.icon).toBeDefined();
      // lucide-react components are functions / objects with displayName
      expect(typeof item.icon === "function" || typeof item.icon === "object").toBe(
        true
      );
    }
  });
});
