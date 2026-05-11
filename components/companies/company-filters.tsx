"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  COMPANY_STATUSES,
  COMPANY_STATUS_LABEL,
} from "@/lib/schemas/company";

interface CompanyFiltersProps {
  industries: string[];
}

export function CompanyFilters({ industries }: CompanyFiltersProps) {
  const router = useRouter();
  const params = useSearchParams();
  const [search, setSearch] = React.useState(params.get("q") ?? "");

  const status = params.get("status") ?? "ALL";
  const industry = params.get("industry") ?? "ALL";
  const sort = params.get("sort") ?? "name";

  React.useEffect(() => {
    setSearch(params.get("q") ?? "");
  }, [params]);

  function update(next: Record<string, string | null>) {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v === null || v === "") sp.delete(k);
      else sp.set(k, v);
    }
    sp.delete("page");
    router.push(`/companies?${sp.toString()}`);
  }

  React.useEffect(() => {
    const handle = setTimeout(() => {
      const current = params.get("q") ?? "";
      if (search !== current) {
        update({ q: search || null });
      }
    }, 300);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const hasActiveFilter =
    (params.get("q") ?? "") !== "" ||
    status !== "ALL" ||
    industry !== "ALL" ||
    sort !== "name";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative flex-1 min-w-[16rem]">
        <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm theo tên hoặc ngành..."
          className="pl-8"
        />
      </div>

      <Select
        value={status}
        onValueChange={(v) => update({ status: v === "ALL" ? null : v })}
      >
        <SelectTrigger className="w-[140px]">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">Tất cả status</SelectItem>
          {COMPANY_STATUSES.map((s) => (
            <SelectItem key={s} value={s}>
              {COMPANY_STATUS_LABEL[s]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={industry}
        onValueChange={(v) => update({ industry: v === "ALL" ? null : v })}
      >
        <SelectTrigger className="w-[160px]">
          <SelectValue placeholder="Ngành" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">Tất cả ngành</SelectItem>
          {industries.map((i) => (
            <SelectItem key={i} value={i}>
              {i}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={sort}
        onValueChange={(v) => update({ sort: v === "name" ? null : v })}
      >
        <SelectTrigger className="w-[160px]">
          <SelectValue placeholder="Sort" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="name">Theo tên</SelectItem>
          <SelectItem value="lastContact">Liên hệ gần nhất</SelectItem>
        </SelectContent>
      </Select>

      {hasActiveFilter && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="gap-1"
          onClick={() => router.push("/companies")}
        >
          <X className="h-3 w-3" />
          Xóa filter
        </Button>
      )}
    </div>
  );
}
