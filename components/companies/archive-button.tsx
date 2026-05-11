"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Archive, ArchiveRestore } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { archiveCompany, unarchiveCompany } from "@/lib/actions/companies";

interface ArchiveButtonProps {
  companyId: string;
  archived: boolean;
}

export function ArchiveButton({ companyId, archived }: ArchiveButtonProps) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  function run() {
    if (
      !confirm(
        archived
          ? "Khôi phục doanh nghiệp này?"
          : "Lưu trữ doanh nghiệp này? Bạn có thể khôi phục lại sau."
      )
    )
      return;
    startTransition(async () => {
      const result = archived
        ? await unarchiveCompany({ id: companyId })
        : await archiveCompany({ id: companyId });
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success(archived ? "Đã khôi phục" : "Đã lưu trữ");
      router.refresh();
    });
  }

  return (
    <Button variant="outline" size="sm" onClick={run} disabled={pending} className="gap-1">
      {archived ? (
        <>
          <ArchiveRestore className="h-4 w-4" />
          Khôi phục
        </>
      ) : (
        <>
          <Archive className="h-4 w-4" />
          Lưu trữ
        </>
      )}
    </Button>
  );
}
