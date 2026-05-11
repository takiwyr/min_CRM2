"use client";

import { AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react";
import type { PreviewRow } from "@/lib/actions/import";
import { cn } from "@/lib/utils";

interface PreviewTableProps<T> {
  headers: string[];
  rows: PreviewRow<T>[];
  maxValidRows?: number;
}

export function PreviewTable<T>({
  headers,
  rows,
  maxValidRows = 10,
}: PreviewTableProps<T>) {
  const validRows = rows
    .filter((r) => r.errors.length === 0)
    .slice(0, maxValidRows);
  const errorRows = rows.filter((r) => r.errors.length > 0);

  return (
    <div className="space-y-4">
      {validRows.length > 0 && (
        <div>
          <div className="mb-2 flex items-center gap-1.5 text-sm font-medium">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            <span>
              {validRows.length} dòng đầu tiên hợp lệ (xem trước, tối đa {maxValidRows})
            </span>
          </div>
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full text-xs">
              <thead className="border-b bg-muted/30">
                <tr className="text-left">
                  <th className="px-3 py-2 font-medium">#</th>
                  {headers.map((h) => (
                    <th key={h} className="px-3 py-2 font-medium whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                  <th className="px-3 py-2 font-medium">Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {validRows.map((r) => (
                  <tr
                    key={r.rowNumber}
                    className={cn(
                      "border-b last:border-0",
                      r.duplicateExisting && "bg-amber-500/5"
                    )}
                  >
                    <td className="px-3 py-2 text-muted-foreground tabular-nums">
                      {r.rowNumber}
                    </td>
                    {headers.map((h) => (
                      <td
                        key={h}
                        className="px-3 py-2 max-w-[200px] truncate"
                        title={r.raw[h] ?? ""}
                      >
                        {r.raw[h] ?? ""}
                      </td>
                    ))}
                    <td className="px-3 py-2">
                      {r.duplicateExisting ? (
                        <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                          <AlertTriangle className="h-3 w-3" />
                          Trùng
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="h-3 w-3" />
                          Mới
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {errorRows.length > 0 && (
        <div>
          <div className="mb-2 flex items-center gap-1.5 text-sm font-medium text-destructive">
            <AlertCircle className="h-4 w-4" />
            <span>{errorRows.length} dòng có lỗi</span>
          </div>
          <div className="max-h-60 overflow-y-auto rounded-md border bg-destructive/5">
            <ul className="divide-y divide-destructive/20 text-xs">
              {errorRows.map((r) => (
                <li key={r.rowNumber} className="px-3 py-2">
                  <div className="font-medium text-destructive">
                    Dòng {r.rowNumber}
                  </div>
                  <ul className="mt-1 list-disc pl-5 text-destructive/90">
                    {r.errors.map((err, idx) => (
                      <li key={idx}>{err}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
