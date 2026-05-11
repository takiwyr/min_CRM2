"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Archive, ArchiveRestore } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { archiveContact, unarchiveContact } from "@/lib/actions/contacts";

interface ContactArchiveButtonProps {
  contactId: string;
  archived: boolean;
}

export function ContactArchiveButton({
  contactId,
  archived,
}: ContactArchiveButtonProps) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  function run() {
    if (
      !confirm(
        archived
          ? "Khôi phục liên hệ này?"
          : "Lưu trữ liên hệ này? Bạn có thể khôi phục lại sau."
      )
    )
      return;
    startTransition(async () => {
      const result = archived
        ? await unarchiveContact({ id: contactId })
        : await archiveContact({ id: contactId });
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success(archived ? "Đã khôi phục" : "Đã lưu trữ");
      router.refresh();
    });
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={run}
      disabled={pending}
      className="gap-1"
    >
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
