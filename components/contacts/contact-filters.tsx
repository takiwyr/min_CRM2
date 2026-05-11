"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DECISION_ROLES,
  DECISION_ROLE_LABEL,
} from "@/lib/schemas/contact";

interface ContactFiltersProps {
  companies: { id: string; name: string }[];
}

export function ContactFilters({ companies }: ContactFiltersProps) {
  const router = useRouter();
  const params = useSearchParams();
  const [search, setSearch] = React.useState(params.get("q") ?? "");

  const role = params.get("role") ?? "ALL";
  const companyId = params.get("companyId") ?? "ALL";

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
    router.push(`/contacts?${sp.toString()}`);
  }

  React.useEffect(() => {
    const handle = setTimeout(() => {
      const current = params.get("q") ?? "";
      if (search !== current) update({ q: search || null });
    }, 300);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const hasFilter =
    (params.get("q") ?? "") !== "" || role !== "ALL" || companyId !== "ALL";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative flex-1 min-w-[16rem]">
        <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm theo tên, email, chức danh, công ty..."
          className="pl-8"
        />
      </div>

      <Select
        value={role}
        onValueChange={(v) => update({ role: v === "ALL" ? null : v })}
      >
        <SelectTrigger className="w-[180px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">Tất cả vai trò</SelectItem>
          {DECISION_ROLES.map((r) => (
            <SelectItem key={r} value={r}>
              {DECISION_ROLE_LABEL[r]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={companyId}
        onValueChange={(v) => update({ companyId: v === "ALL" ? null : v })}
      >
        <SelectTrigger className="w-[200px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">Tất cả công ty</SelectItem>
          {companies.map((c) => (
            <SelectItem key={c.id} value={c.id}>
              {c.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {hasFilter && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="gap-1"
          onClick={() => router.push("/contacts")}
        >
          <X className="h-3 w-3" />
          Xóa filter
        </Button>
      )}
    </div>
  );
}
