import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CsvImportPanel } from "@/components/import/csv-import-panel";
import {
  ImportTabs,
  type ImportTab,
} from "@/components/import/import-tabs";

interface PageProps {
  searchParams: Promise<{ tab?: string }>;
}

const VALID_TABS: ImportTab[] = ["companies", "contacts"];

export default async function ImportPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const tab: ImportTab = VALID_TABS.includes(sp.tab as ImportTab)
    ? (sp.tab as ImportTab)
    : "companies";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Import CSV</h1>
          <p className="text-sm text-muted-foreground">
            Nhập hàng loạt doanh nghiệp hoặc liên hệ từ file CSV. Hệ thống tự
            phát hiện trùng lặp và cho phép xem trước trước khi ghi.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/settings">
            <ChevronLeft className="h-4 w-4" />
            Quay lại Cài đặt
          </Link>
        </Button>
      </div>

      <ImportTabs active={tab} />

      <CsvImportPanel mode={tab} />
    </div>
  );
}
