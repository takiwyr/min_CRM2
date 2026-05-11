import Link from "next/link";
import { Plus, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  COMPANY_STATUSES,
  type CompanyStatusValue,
} from "@/lib/schemas/company";
import { listCompanies, listIndustriesForUser } from "@/lib/data/companies";
import { CompanyFilters } from "@/components/companies/company-filters";
import { CompanyStatusBadge } from "@/components/companies/status-badge";
import { TagPill } from "@/components/tags/tag-pill";
import { formatRelative } from "@/lib/utils";

interface PageProps {
  searchParams: Promise<{
    q?: string;
    status?: string;
    industry?: string;
    sort?: string;
    page?: string;
  }>;
}

function parseStatus(v: string | undefined): CompanyStatusValue | "ALL" {
  if (!v) return "ALL";
  if ((COMPANY_STATUSES as readonly string[]).includes(v)) {
    return v as CompanyStatusValue;
  }
  return "ALL";
}

export default async function CompaniesPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);
  const sort = sp.sort === "lastContact" ? "lastContact" : "name";

  const [{ items, total }, industries] = await Promise.all([
    listCompanies({
      search: sp.q ?? "",
      status: parseStatus(sp.status),
      industry: sp.industry,
      page,
      pageSize: 20,
      sort,
    }),
    listIndustriesForUser(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / 20));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Doanh nghiệp</h1>
          <p className="text-sm text-muted-foreground">
            {total} doanh nghiệp đang hoạt động.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline">
            <Link href="/settings/import?tab=companies">
              <Upload className="h-4 w-4" />
              Import CSV
            </Link>
          </Button>
          <Button asChild>
            <Link href="/companies/new">
              <Plus className="h-4 w-4" />
              Doanh nghiệp mới
            </Link>
          </Button>
        </div>
      </div>

      <CompanyFilters industries={industries} />

      {items.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 p-12 text-center">
          <p className="font-medium">Chưa có doanh nghiệp nào.</p>
          <p className="text-sm text-muted-foreground">
            Thêm doanh nghiệp đầu tiên để bắt đầu quản lý quan hệ.
          </p>
          <Button asChild className="mt-2">
            <Link href="/companies/new">
              <Plus className="h-4 w-4" />
              Thêm doanh nghiệp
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
                  <th className="px-4 py-2 font-medium">Ngành</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 font-medium">Tags</th>
                  <th className="px-4 py-2 font-medium text-right">Liên hệ</th>
                  <th className="px-4 py-2 font-medium">Liên hệ cuối</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id} className="border-b last:border-0 hover:bg-muted/20">
                    <td className="px-4 py-3">
                      <Link
                        href={`/companies/${c.id}`}
                        className="font-medium hover:underline"
                      >
                        {c.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {c.industry ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <CompanyStatusBadge status={c.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {c.tags.length === 0 ? (
                          <span className="text-xs text-muted-foreground">—</span>
                        ) : (
                          c.tags.map((t) => (
                            <TagPill key={t.id} name={t.name} color={t.color} />
                          ))
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {c.contactCount}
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
          <Button
            asChild
            size="sm"
            variant="outline"
            disabled={page <= 1}
          >
            <Link
              href={{
                pathname: "/companies",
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
                pathname: "/companies",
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
