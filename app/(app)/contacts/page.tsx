import Link from "next/link";
import { Plus, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DECISION_ROLES,
  type DecisionRoleValue,
} from "@/lib/schemas/contact";
import { listContacts, listCompaniesForPicker } from "@/lib/data/contacts";
import { ContactFilters } from "@/components/contacts/contact-filters";
import { DecisionRoleBadge } from "@/components/contacts/decision-role-badge";
import { TagPill } from "@/components/tags/tag-pill";
import { formatRelative } from "@/lib/utils";

interface PageProps {
  searchParams: Promise<{
    q?: string;
    role?: string;
    companyId?: string;
    page?: string;
  }>;
}

function parseRole(v: string | undefined): DecisionRoleValue | "ALL" {
  if (!v) return "ALL";
  if ((DECISION_ROLES as readonly string[]).includes(v)) {
    return v as DecisionRoleValue;
  }
  return "ALL";
}

export default async function ContactsPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);

  const [{ items, total }, companies] = await Promise.all([
    listContacts({
      search: sp.q ?? "",
      decisionRole: parseRole(sp.role),
      companyId: sp.companyId,
      page,
      pageSize: 20,
    }),
    listCompaniesForPicker(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / 20));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Liên hệ</h1>
          <p className="text-sm text-muted-foreground">
            {total} liên hệ đang hoạt động.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline">
            <Link href="/settings/import?tab=contacts">
              <Upload className="h-4 w-4" />
              Import CSV
            </Link>
          </Button>
          <Button asChild>
            <Link href="/contacts/new">
              <Plus className="h-4 w-4" />
              Liên hệ mới
            </Link>
          </Button>
        </div>
      </div>

      <ContactFilters companies={companies} />

      {items.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 p-12 text-center">
          <p className="font-medium">Chưa có liên hệ nào.</p>
          <p className="text-sm text-muted-foreground">
            Thêm liên hệ đầu tiên để theo dõi quan hệ với người ra quyết định.
          </p>
          <Button asChild className="mt-2">
            <Link href="/contacts/new">
              <Plus className="h-4 w-4" />
              Thêm liên hệ
            </Link>
          </Button>
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/30">
                <tr className="text-left">
                  <th className="px-4 py-2 font-medium">Tên</th>
                  <th className="px-4 py-2 font-medium">Chức danh</th>
                  <th className="px-4 py-2 font-medium">Vai trò</th>
                  <th className="px-4 py-2 font-medium">Công ty chính</th>
                  <th className="px-4 py-2 font-medium">Tags</th>
                  <th className="px-4 py-2 font-medium">Liên hệ cuối</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr
                    key={c.id}
                    className="border-b last:border-0 hover:bg-muted/20"
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/contacts/${c.id}`}
                        className="font-medium hover:underline"
                      >
                        {c.lastName} {c.firstName}
                      </Link>
                      {c.email && (
                        <div className="text-xs text-muted-foreground">
                          {c.email}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {c.title ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <DecisionRoleBadge role={c.decisionRole} />
                    </td>
                    <td className="px-4 py-3">
                      {c.primaryCompany ? (
                        <Link
                          href={`/companies/${c.primaryCompany.id}`}
                          className="hover:underline"
                        >
                          {c.primaryCompany.name}
                        </Link>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {c.tags.length === 0 ? (
                          <span className="text-xs text-muted-foreground">
                            —
                          </span>
                        ) : (
                          c.tags.map((t) => (
                            <TagPill key={t.id} name={t.name} color={t.color} />
                          ))
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {formatRelative(c.lastContactAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm">
          <span className="text-muted-foreground">
            Trang {page} / {totalPages}
          </span>
          <Button asChild size="sm" variant="outline" disabled={page <= 1}>
            <Link
              href={{
                pathname: "/contacts",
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
                pathname: "/contacts",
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
