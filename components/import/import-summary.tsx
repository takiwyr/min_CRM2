"use client";

import { CheckCircle2, AlertTriangle, MinusCircle, XCircle } from "lucide-react";
import type { ImportResult } from "@/lib/schemas/import";
import { cn } from "@/lib/utils";

const ICONS = {
  inserted: CheckCircle2,
  updated: AlertTriangle,
  skipped: MinusCircle,
  failed: XCircle,
} as const;

const LABELS: Record<keyof ImportResult, string> = {
  inserted: "Đã thêm mới",
  updated: "Đã cập nhật",
  skipped: "Đã bỏ qua",
  failed: "Thất bại",
};

const TONES: Record<keyof ImportResult, string> = {
  inserted: "border-emerald-500/50 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400",
  updated: "border-amber-500/50 bg-amber-500/5 text-amber-700 dark:text-amber-400",
  skipped: "border-muted bg-muted/30 text-muted-foreground",
  failed: "border-destructive/50 bg-destructive/5 text-destructive",
};

export function ImportSummary({ result }: { result: ImportResult }) {
  const keys: (keyof ImportResult)[] = ["inserted", "updated", "skipped", "failed"];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {keys.map((k) => {
        const Icon = ICONS[k];
        return (
          <div
            key={k}
            className={cn(
              "flex flex-col items-start gap-1 rounded-md border p-3",
              TONES[k]
            )}
          >
            <div className="flex items-center gap-1.5 text-xs font-medium">
              <Icon className="h-3.5 w-3.5" />
              <span>{LABELS[k]}</span>
            </div>
            <div className="text-2xl font-semibold tabular-nums">{result[k]}</div>
          </div>
        );
      })}
    </div>
  );
}
