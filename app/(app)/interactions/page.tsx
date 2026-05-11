import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  listInteractions,
  listContactsForPicker,
} from "@/lib/data/interactions";
import { listCompaniesForPicker } from "@/lib/data/contacts";
import {
  INTERACTION_TYPES,
  type InteractionTypeValue,
} from "@/lib/schemas/interaction";
import { InteractionFilters } from "@/components/interactions/interaction-filters";
import { InteractionRow } from "@/components/interactions/interaction-row";
import { LogInteractionButton } from "@/components/interactions/log-interaction-button";

interface PageProps {
  searchParams: Promise<{
    q?: string;
    type?: string;
    contactId?: string;
    companyId?: string;
    from?: string;
    to?: string;
    page?: string;
  }>;
}

function parseType(v: string | undefined): InteractionTypeValue | "ALL" {
  if (!v) return "ALL";
  if ((INTERACTION_TYPES as readonly string[]).includes(v)) {
    return v as InteractionTypeValue;
  }
  return "ALL";
}

const DAY_FORMAT = new Intl.DateTimeFormat("vi-VN", {
  weekday: "long",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

function dayKey(date: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function relativeDay(key: string) {
  const today = dayKey(new Date());
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const yesterday = dayKey(y);
  if (key === today) return "Hôm nay";
  if (key === yesterday) return "Hôm qua";
  return null;
}

export default async function InteractionsPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);

  const [{ items, total }, contacts, companies] = await Promise.all([
    listInteractions({
      search: sp.q ?? "",
      type: parseType(sp.type),
      contactId: sp.contactId,
      companyId: sp.companyId,
      from: sp.from,
      to: sp.to,
      page,
      pageSize: 30,
    }),
    listContactsForPicker(),
    listCompaniesForPicker(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / 30));

  const groups = new Map<string, typeof items>();
  for (const it of items) {
    const key = dayKey(it.occurredAt);
    const arr = groups.get(key) ?? [];
    arr.push(it);
    groups.set(key, arr);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tương tác</h1>
          <p className="text-sm text-muted-foreground">
            {total} tương tác đã ghi log.
          </p>
        </div>
        <LogInteractionButton contacts={contacts} companies={companies} />
      </div>

      <InteractionFilters contacts={contacts} companies={companies} />

      {items.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 p-12 text-center">
          <p className="font-medium">Chưa có tương tác nào.</p>
          <p className="text-sm text-muted-foreground">
            Ghi log cuộc gọi, email, cuộc họp đầu tiên để giữ context cho lần sau.
          </p>
          <div className="mt-2">
            <LogInteractionButton contacts={contacts} companies={companies} />
          </div>
        </Card>
      ) : (
        <div className="space-y-6">
          {Array.from(groups.entries()).map(([key, group]) => {
            const sample = group[0]!.occurredAt;
            const rel = relativeDay(key);
            const heading = rel ?? DAY_FORMAT.format(sample);
            return (
              <section key={key} className="space-y-2">
                <h2 className="sticky top-14 z-10 -mx-1 bg-background/95 px-1 py-1 text-xs font-medium uppercase tracking-wide text-muted-foreground backdrop-blur">
                  {heading}
                </h2>
                <div className="space-y-2">
                  {group.map((it) => (
                    <InteractionRow
                      key={it.id}
                      item={it}
                      contacts={contacts}
                      companies={companies}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm">
          <span className="text-muted-foreground">
            Trang {page} / {totalPages}
          </span>
          <Button asChild size="sm" variant="outline" disabled={page <= 1}>
            <Link
              href={{
                pathname: "/interactions",
                query: { ...sp, page: String(page - 1) },
              }}
            >
              Trước
            </Link>
          </Button>
          <Button
            asChild
            size="sm"
            variant="outline"
            disabled={page >= totalPages}
          >
            <Link
              href={{
                pathname: "/interactions",
                query: { ...sp, page: String(page + 1) },
              }}
            >
              Sau
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}
