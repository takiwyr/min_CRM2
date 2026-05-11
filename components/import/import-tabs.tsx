import Link from "next/link";
import { cn } from "@/lib/utils";

export type ImportTab = "companies" | "contacts";

const TABS: { value: ImportTab; label: string }[] = [
  { value: "companies", label: "Doanh nghiệp" },
  { value: "contacts", label: "Liên hệ" },
];

export function ImportTabs({ active }: { active: ImportTab }) {
  return (
    <div className="flex items-center gap-1 border-b">
      {TABS.map((t) => {
        const isActive = t.value === active;
        return (
          <Link
            key={t.value}
            href={`/settings/import?tab=${t.value}`}
            scroll={false}
            className={cn(
              "relative -mb-px px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "border-b-2 border-foreground text-foreground"
                : "border-b-2 border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}
