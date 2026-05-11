"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Download, Upload, X, Loader2, FileText, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  previewCompanyCsv,
  previewContactCsv,
  commitCompanyImport,
  commitContactImport,
  type PreviewPayload,
} from "@/lib/actions/import";
import {
  IMPORT_COMPANY_HEADERS,
  IMPORT_CONTACT_HEADERS,
  type CompanyImportRow,
  type ContactImportRow,
  type DuplicateMode,
  type ImportResult,
} from "@/lib/schemas/import";
import { cn } from "@/lib/utils";
import { PreviewTable } from "./preview-table";
import { ImportSummary } from "./import-summary";

const MAX_FILE_SIZE = 2 * 1024 * 1024;

const COMPANY_TEMPLATE_ROW =
  "ABC Corp,FinTech,https://abc.example.com,0901234567,123 Đường ABC,ACTIVE,Đối tác chiến lược,VIP;Lead 2026";
const CONTACT_TEMPLATE_ROW =
  "Văn A,Nguyễn,CEO,DECISION_MAKER,a@example.com,0901234567,https://linkedin.com/in/a,1985-03-15,Đối tác lâu năm,VIP,ABC Corp";

type Mode = "companies" | "contacts";
type Phase = "upload" | "previewing" | "preview" | "committing" | "done";

export interface CsvImportPanelProps {
  mode: Mode;
}

interface PanelState {
  phase: Phase;
  fileName: string | null;
  fileSize: number | null;
  duplicateMode: DuplicateMode;
  preview: PreviewPayload<CompanyImportRow | ContactImportRow> | null;
  result: ImportResult | null;
}

const INITIAL_STATE: PanelState = {
  phase: "upload",
  fileName: null,
  fileSize: null,
  duplicateMode: "skip",
  preview: null,
  result: null,
};

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function downloadTemplate(mode: Mode) {
  const headers =
    mode === "companies" ? IMPORT_COMPANY_HEADERS : IMPORT_CONTACT_HEADERS;
  const exampleRow =
    mode === "companies" ? COMPANY_TEMPLATE_ROW : CONTACT_TEMPLATE_ROW;
  const content = `﻿${headers.join(",")}\n${exampleRow}\n`;
  const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = mode === "companies" ? "companies-template.csv" : "contacts-template.csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function CsvImportPanel({ mode }: CsvImportPanelProps) {
  const router = useRouter();
  const [state, setState] = React.useState<PanelState>(INITIAL_STATE);
  const [dragOver, setDragOver] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const isCompanies = mode === "companies";
  const headerLabel = isCompanies ? "doanh nghiệp" : "liên hệ";

  React.useEffect(() => {
    setState(INITIAL_STATE);
  }, [mode]);

  function reset() {
    setState(INITIAL_STATE);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function validateFile(file: File): string | null {
    if (file.size === 0) return "File rỗng";
    if (file.size > MAX_FILE_SIZE) return "File vượt quá 2 MB";
    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".csv")) return "Chỉ chấp nhận file .csv";
    return null;
  }

  async function handleFile(file: File) {
    const err = validateFile(file);
    if (err) {
      toast.error(err);
      return;
    }

    setState((s) => ({
      ...s,
      phase: "previewing",
      fileName: file.name,
      fileSize: file.size,
      preview: null,
      result: null,
    }));

    const fd = new FormData();
    fd.append("file", file);

    try {
      const res = isCompanies
        ? await previewCompanyCsv(fd)
        : await previewContactCsv(fd);

      if (!res.ok) {
        toast.error(res.message);
        setState((s) => ({ ...s, phase: "upload" }));
        return;
      }
      setState((s) => ({
        ...s,
        phase: "preview",
        preview: res.data as PreviewPayload<CompanyImportRow | ContactImportRow>,
      }));
    } catch (e) {
      console.error(e);
      toast.error("Không thể đọc file. Vui lòng thử lại.");
      setState((s) => ({ ...s, phase: "upload" }));
    }
  }

  function onInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }

  function onDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  }

  async function commit() {
    if (!state.preview) return;
    const validRows = state.preview.rows
      .filter((r) => r.data !== null && r.errors.length === 0)
      .map((r) => r.data!);

    if (validRows.length === 0) {
      toast.error("Không có dòng hợp lệ để import");
      return;
    }

    if (state.duplicateMode === "skip") {
      const skippableDupes = state.preview.rows.filter(
        (r) => r.data && r.errors.length === 0 && r.duplicateExisting
      ).length;
      if (skippableDupes > 0 && validRows.length === skippableDupes) {
        const proceed = window.confirm(
          `Tất cả ${validRows.length} dòng đều trùng với dữ liệu hiện có và sẽ bị bỏ qua. Tiếp tục?`
        );
        if (!proceed) return;
      }
    }

    setState((s) => ({ ...s, phase: "committing" }));

    try {
      const res = isCompanies
        ? await commitCompanyImport({
            rows: validRows as CompanyImportRow[],
            mode: state.duplicateMode,
          })
        : await commitContactImport({
            rows: validRows as ContactImportRow[],
            mode: state.duplicateMode,
          });

      if (!res.ok) {
        toast.error(res.message);
        setState((s) => ({ ...s, phase: "preview" }));
        return;
      }

      const r = res.data;
      const total = r.inserted + r.updated + r.skipped + r.failed;
      toast.success(
        `Hoàn tất ${total} dòng — thêm: ${r.inserted}, cập nhật: ${r.updated}, bỏ qua: ${r.skipped}, lỗi: ${r.failed}`
      );
      setState((s) => ({ ...s, phase: "done", result: r }));
      router.refresh();
    } catch (e) {
      console.error(e);
      toast.error("Import thất bại. Vui lòng thử lại.");
      setState((s) => ({ ...s, phase: "preview" }));
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="text-base">
            Import {headerLabel} từ CSV
          </CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            File UTF-8, tối đa 2 MB / 5000 dòng. Cột bắt buộc:{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">
              {isCompanies ? "name" : "firstName, lastName"}
            </code>
            .
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => downloadTemplate(mode)}
          type="button"
        >
          <Download className="h-4 w-4" />
          Tải template
        </Button>
      </CardHeader>
      <CardContent className="space-y-6">
        {state.phase === "upload" && (
          <div
            className={cn(
              "flex flex-col items-center justify-center gap-3 rounded-md border-2 border-dashed p-10 text-center transition-colors",
              dragOver
                ? "border-primary bg-primary/5"
                : "border-muted-foreground/25 bg-muted/20"
            )}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
          >
            <Upload className="h-8 w-8 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">
                Kéo & thả file CSV vào đây
              </p>
              <p className="text-xs text-muted-foreground">
                hoặc bấm nút bên dưới để chọn file
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <FileText className="h-4 w-4" />
              Chọn file CSV
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={onInputChange}
            />
          </div>
        )}

        {state.phase === "previewing" && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Đang đọc và kiểm tra file...</span>
            </div>
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        )}

        {(state.phase === "preview" ||
          state.phase === "committing") &&
          state.preview && (
            <PreviewSection
              fileName={state.fileName!}
              fileSize={state.fileSize!}
              preview={state.preview}
              duplicateMode={state.duplicateMode}
              onModeChange={(m) =>
                setState((s) => ({ ...s, duplicateMode: m }))
              }
              onCancel={reset}
              onCommit={commit}
              isCommitting={state.phase === "committing"}
            />
          )}

        {state.phase === "done" && state.result && (
          <div className="space-y-4">
            <ImportSummary result={state.result} />
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={reset} variant="outline" type="button">
                Import file khác
              </Button>
              <Button
                type="button"
                onClick={() =>
                  router.push(isCompanies ? "/companies" : "/contacts")
                }
              >
                Xem danh sách {headerLabel}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface PreviewSectionProps {
  fileName: string;
  fileSize: number;
  preview: PreviewPayload<CompanyImportRow | ContactImportRow>;
  duplicateMode: DuplicateMode;
  onModeChange: (m: DuplicateMode) => void;
  onCancel: () => void;
  onCommit: () => void;
  isCommitting: boolean;
}

function PreviewSection({
  fileName,
  fileSize,
  preview,
  duplicateMode,
  onModeChange,
  onCancel,
  onCommit,
  isCommitting,
}: PreviewSectionProps) {
  const validCanCommit = preview.validCount;
  const hasFileErrors = preview.fileErrors.length > 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-muted/30 px-3 py-2">
        <div className="flex items-center gap-2 text-sm">
          <FileText className="h-4 w-4 text-muted-foreground" />
          <span className="font-medium">{fileName}</span>
          <span className="text-xs text-muted-foreground">
            ({formatBytes(fileSize)})
          </span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onCancel}
          disabled={isCommitting}
          type="button"
        >
          <X className="h-4 w-4" />
          Huỷ
        </Button>
      </div>

      {hasFileErrors && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3">
          <div className="flex items-center gap-1.5 text-sm font-medium text-destructive">
            <AlertCircle className="h-4 w-4" />
            <span>Vấn đề với file</span>
          </div>
          <ul className="mt-1 list-disc pl-5 text-xs text-destructive/90">
            {preview.fileErrors.map((e, idx) => (
              <li key={idx}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Tổng dòng" value={preview.totalRows} />
        <Stat
          label="Hợp lệ"
          value={preview.validCount}
          tone="emerald"
        />
        <Stat
          label="Trùng (DB)"
          value={preview.duplicateCount}
          tone="amber"
        />
        <Stat
          label="Lỗi"
          value={preview.errorCount}
          tone="destructive"
        />
      </div>

      <div className="space-y-2 rounded-md border p-3">
        <Label className="text-sm font-medium">Khi gặp dòng trùng</Label>
        <div className="grid gap-2 sm:grid-cols-2">
          <label
            className={cn(
              "flex cursor-pointer items-start gap-2 rounded-md border p-3 text-sm transition-colors",
              duplicateMode === "skip"
                ? "border-primary bg-primary/5"
                : "border-muted hover:border-muted-foreground/40"
            )}
          >
            <input
              type="radio"
              name="dupeMode"
              checked={duplicateMode === "skip"}
              onChange={() => onModeChange("skip")}
              disabled={isCommitting}
              className="mt-0.5"
            />
            <div>
              <div className="font-medium">Bỏ qua (mặc định)</div>
              <div className="text-xs text-muted-foreground">
                Giữ nguyên dữ liệu hiện có, không ghi đè.
              </div>
            </div>
          </label>
          <label
            className={cn(
              "flex cursor-pointer items-start gap-2 rounded-md border p-3 text-sm transition-colors",
              duplicateMode === "update"
                ? "border-primary bg-primary/5"
                : "border-muted hover:border-muted-foreground/40"
            )}
          >
            <input
              type="radio"
              name="dupeMode"
              checked={duplicateMode === "update"}
              onChange={() => onModeChange("update")}
              disabled={isCommitting}
              className="mt-0.5"
            />
            <div>
              <div className="font-medium">Cập nhật</div>
              <div className="text-xs text-muted-foreground">
                Ghi đè các trường có dữ liệu mới (tags được merge).
              </div>
            </div>
          </label>
        </div>
      </div>

      <PreviewTable
        headers={preview.headers}
        rows={preview.rows}
        maxValidRows={10}
      />

      <div className="flex flex-wrap items-center justify-end gap-2 border-t pt-4">
        <Button
          variant="outline"
          onClick={onCancel}
          disabled={isCommitting}
          type="button"
        >
          Huỷ
        </Button>
        <Button
          onClick={onCommit}
          disabled={validCanCommit === 0 || isCommitting}
          type="button"
        >
          {isCommitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Đang import...
            </>
          ) : (
            <>
              <Upload className="h-4 w-4" />
              Import {validCanCommit} dòng hợp lệ
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone?: "emerald" | "amber" | "destructive";
}) {
  const toneClass = tone
    ? {
        emerald:
          "border-emerald-500/40 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400",
        amber:
          "border-amber-500/40 bg-amber-500/5 text-amber-700 dark:text-amber-400",
        destructive:
          "border-destructive/40 bg-destructive/5 text-destructive",
      }[tone]
    : "border-muted bg-muted/30";
  return (
    <div className={cn("rounded-md border p-3", toneClass)}>
      <div className="text-xs font-medium uppercase tracking-wide opacity-80">
        {label}
      </div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
    </div>
  );
}
