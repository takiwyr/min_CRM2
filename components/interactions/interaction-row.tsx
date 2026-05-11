"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Phone, Mail, Calendar, FileText, MessageSquare, CalendarDays, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  INTERACTION_TYPE_LABEL,
  type InteractionTypeValue,
} from "@/lib/schemas/interaction";
import { LogInteractionDialog } from "./log-interaction-dialog";
import { deleteInteraction } from "@/lib/actions/interactions";
import { cn } from "@/lib/utils";

const TYPE_ICON: Record<InteractionTypeValue, React.ComponentType<{ className?: string }>> = {
  CALL: Phone,
  EMAIL: Mail,
  MEETING: Calendar,
  NOTE: FileText,
  MESSAGE: MessageSquare,
  EVENT: CalendarDays,
};

const TYPE_COLOR: Record<InteractionTypeValue, string> = {
  CALL: "text-blue-600 dark:text-blue-400",
  EMAIL: "text-violet-600 dark:text-violet-400",
  MEETING: "text-emerald-600 dark:text-emerald-400",
  NOTE: "text-slate-600 dark:text-slate-400",
  MESSAGE: "text-amber-600 dark:text-amber-400",
  EVENT: "text-pink-600 dark:text-pink-400",
};

interface InteractionItem {
  id: string;
  type: InteractionTypeValue;
  subject: string;
  summary: string | null;
  nextSteps: string | null;
  occurredAt: Date;
  contact: { id: string; firstName: string; lastName: string } | null;
  company: { id: string; name: string } | null;
}

interface InteractionRowProps {
  item: InteractionItem;
  contacts: {
    id: string;
    firstName: string;
    lastName: string;
    title: string | null;
    primaryCompany: { id: string; name: string } | null;
  }[];
  companies: { id: string; name: string }[];
}

export function InteractionRow({ item, contacts, companies }: InteractionRowProps) {
  const router = useRouter();
  const [editOpen, setEditOpen] = React.useState(false);
  const [pending, startTransition] = React.useTransition();

  const Icon = TYPE_ICON[item.type];
  const color = TYPE_COLOR[item.type];
  const time = item.occurredAt.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });

  function onDelete() {
    if (!confirm("Xóa tương tác này?")) return;
    startTransition(async () => {
      const result = await deleteInteraction({ id: item.id });
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success("Đã xóa tương tác");
      router.refresh();
    });
  }

  return (
    <div className="rounded-md border bg-card p-3 transition-colors hover:bg-muted/30">
      <div className="flex items-start gap-3">
        <div className={cn("mt-0.5 rounded-md bg-muted/50 p-1.5", color)}>
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="text-[10px]">
              {INTERACTION_TYPE_LABEL[item.type]}
            </Badge>
            <h3 className="truncate font-medium">{item.subject}</h3>
            <span className="ml-auto text-xs text-muted-foreground">{time}</span>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {item.contact && (
              <Link
                href={`/contacts/${item.contact.id}`}
                className="hover:text-foreground hover:underline"
              >
                {item.contact.lastName} {item.contact.firstName}
              </Link>
            )}
            {item.company && (
              <Link
                href={`/companies/${item.company.id}`}
                className="hover:text-foreground hover:underline"
              >
                {item.company.name}
              </Link>
            )}
          </div>

          {item.summary && (
            <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm text-muted-foreground">
              {item.summary}
            </p>
          )}

          {item.nextSteps && (
            <p className="mt-2 rounded-md border-l-2 border-primary/40 bg-muted/30 px-2 py-1 text-xs">
              <span className="font-medium text-foreground">Tiếp theo:</span>{" "}
              <span className="text-muted-foreground">{item.nextSteps}</span>
            </p>
          )}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-7 w-7" disabled={pending}>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setEditOpen(true)}>
              <Pencil className="h-3.5 w-3.5" />
              Sửa
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={onDelete}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Xóa
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <LogInteractionDialog
        mode="edit"
        open={editOpen}
        onOpenChange={setEditOpen}
        contacts={contacts}
        companies={companies}
        initial={{
          id: item.id,
          type: item.type,
          occurredAt: item.occurredAt.toISOString(),
          subject: item.subject,
          summary: item.summary,
          nextSteps: item.nextSteps,
          contactId: item.contact?.id ?? null,
          companyId: item.company?.id ?? null,
        }}
      />
    </div>
  );
}
