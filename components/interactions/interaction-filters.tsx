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
  INTERACTION_TYPES,
  INTERACTION_TYPE_LABEL,
} from "@/lib/schemas/interaction";

interface InteractionFiltersProps {
  contacts: { id: string; firstName: string; lastName: string }[];
  companies: { id: string; name: string }[];
}

export function InteractionFilters({
  contacts,
  companies,
}: InteractionFiltersProps) {
  const router = useRouter();
  const params = useSearchParams();
  const [search, setSearch] = React.useState(params.get("q") ?? "");

  const type = params.get("type") ?? "ALL";
  const contactId = params.get("contactId") ?? "ALL";
  const companyId = params.get("companyId") ?? "ALL";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";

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
    router.push(`/interactions?${sp.toString()}`);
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
    (params.get("q") ?? "") !== "" ||
    type !== "ALL" ||
    contactId !== "ALL" ||
    companyId !== "ALL" ||
    from !== "" ||
    to !== "";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative flex-1 min-w-[16rem]">
        <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm theo tiêu đề, tóm tắt..."
          className="pl-8"
        />
      </div>

      <Select
        value={type}
        onValueChange={(v) => update({ type: v === "ALL" ? null : v })}
      >
        <SelectTrigger className="w-[150px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">Tất cả loại</SelectItem>
          {INTERACTION_TYPES.map((t) => (
            <SelectItem key={t} value={t}>
              {INTERACTION_TYPE_LABEL[t]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={contactId}
        onValueChange={(v) => update({ contactId: v === "ALL" ? null : v })}
      >
        <SelectTrigger className="w-[180px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">Tất cả liên hệ</SelectItem>
          {contacts.map((c) => (
            <SelectItem key={c.id} value={c.id}>
              {c.lastName} {c.firstName}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={companyId}
        onValueChange={(v) => update({ companyId: v === "ALL" ? null : v })}
      >
        <SelectTrigger className="w-[180px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">Tất cả doanh nghiệp</SelectItem>
          {companies.map((c) => (
            <SelectItem key={c.id} value={c.id}>
              {c.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Input
        type="date"
        value={from}
        onChange={(e) => update({ from: e.target.value || null })}
        className="w-[150px]"
        aria-label="Từ ngày"
      />
      <Input
        type="date"
        value={to}
        onChange={(e) => update({ to: e.target.value || null })}
        className="w-[150px]"
        aria-label="Đến ngày"
      />

      {hasFilter && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="gap-1"
          onClick={() => router.push("/interactions")}
        >
          <X className="h-3 w-3" />
          Xóa filter
        </Button>
      )}
    </div>
  );
}
