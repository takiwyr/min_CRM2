"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Clock, MoreHorizontal, Pencil, Trash2, Calendar } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ReminderDialog } from "./reminder-dialog";
import {
  toggleReminderComplete,
  snoozeReminder,
  deleteReminder,
} from "@/lib/actions/reminders";
import { cn } from "@/lib/utils";

interface ReminderItem {
  id: string;
  title: string;
  notes: string | null;
  dueDate: Date;
  completed: boolean;
  completedAt: Date | null;
  contact: { id: string; firstName: string; lastName: string } | null;
  company: { id: string; name: string } | null;
}

interface ReminderCardProps {
  item: ReminderItem;
  variant?: "overdue" | "today" | "upcoming" | "completed";
  contacts: {
    id: string;
    firstName: string;
    lastName: string;
    primaryCompany: { id: string; name: string } | null;
  }[];
  companies: { id: string; name: string }[];
}

const VARIANT_DOT: Record<NonNullable<ReminderCardProps["variant"]>, string> = {
  overdue: "bg-destructive",
  today: "bg-orange-500",
  upcoming: "bg-blue-500",
  completed: "bg-muted-foreground",
};

const DATE_FORMAT = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

function formatDueLabel(d: Date, variant?: ReminderCardProps["variant"]) {
  const now = new Date();
  const todayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
  const dKey = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  if (variant === "completed") return DATE_FORMAT.format(d);
  if (todayKey === dKey) return "Hôm nay";
  const diffMs = d.getTime() - now.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays === 1) return "Ngày mai";
  if (diffDays === -1) return "Hôm qua";
  if (diffDays < 0) return `Trễ ${Math.abs(diffDays)} ngày`;
  if (diffDays > 0 && diffDays <= 7) return `Còn ${diffDays} ngày`;
  return DATE_FORMAT.format(d);
}

export function ReminderCard({
  item,
  variant = "today",
  contacts,
  companies,
}: ReminderCardProps) {
  const router = useRouter();
  const [optimisticCompleted, setOptimisticCompleted] = React.useState(
    item.completed
  );
  const [editOpen, setEditOpen] = React.useState(false);
  const [pending, startTransition] = React.useTransition();

  React.useEffect(() => {
    setOptimisticCompleted(item.completed);
  }, [item.completed]);

  function onToggleComplete(checked: boolean) {
    setOptimisticCompleted(checked);
    startTransition(async () => {
      const result = await toggleReminderComplete({
        id: item.id,
        completed: checked,
      });
      if (!result.ok) {
        toast.error(result.message);
        setOptimisticCompleted(!checked);
        return;
      }
      toast.success(checked ? "Đã hoàn tất" : "Đã mở lại");
      router.refresh();
    });
  }

  function onSnooze(days: number) {
    startTransition(async () => {
      const result = await snoozeReminder({ id: item.id, days });
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success(`Đã hoãn ${days} ngày`);
      router.refresh();
    });
  }

  function onDelete() {
    if (!confirm("Xóa nhắc nhở này?")) return;
    startTransition(async () => {
      const result = await deleteReminder({ id: item.id });
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success("Đã xóa nhắc nhở");
      router.refresh();
    });
  }

  const dotColor = VARIANT_DOT[variant];
  const dueLabel = formatDueLabel(item.dueDate, variant);

  return (
    <div
      className={cn(
        "group flex items-start gap-3 rounded-md border bg-card p-3 transition-colors",
        optimisticCompleted && "opacity-60"
      )}
    >
      <Checkbox
        checked={optimisticCompleted}
        onCheckedChange={(c) => onToggleComplete(c === true)}
        disabled={pending}
        className="mt-0.5"
        aria-label="Hoàn tất"
      />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className={cn("h-2 w-2 rounded-full", dotColor)} />
          <h3
            className={cn(
              "truncate font-medium",
              optimisticCompleted && "line-through"
            )}
          >
            {item.title}
          </h3>
          <span className="ml-auto inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Calendar className="h-3 w-3" />
            {dueLabel}
          </span>
        </div>

        {(item.contact || item.company) && (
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
        )}

        {item.notes && (
          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
            {item.notes}
          </p>
        )}
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            disabled={pending}
            aria-label="Tùy chọn"
          >
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {!optimisticCompleted && (
            <>
              <DropdownMenuItem onClick={() => onSnooze(1)}>
                <Clock className="h-3.5 w-3.5" />
                Hoãn 1 ngày
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onSnooze(3)}>
                <Clock className="h-3.5 w-3.5" />
                Hoãn 3 ngày
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onSnooze(7)}>
                <Clock className="h-3.5 w-3.5" />
                Hoãn 1 tuần
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          )}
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

      <ReminderDialog
        mode="edit"
        open={editOpen}
        onOpenChange={setEditOpen}
        contacts={contacts}
        companies={companies}
        initial={{
          id: item.id,
          title: item.title,
          notes: item.notes,
          dueDate: item.dueDate.toISOString().slice(0, 10),
          contactId: item.contact?.id ?? null,
          companyId: item.company?.id ?? null,
        }}
      />
    </div>
  );
}
