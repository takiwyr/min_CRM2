"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReminderDialog } from "./reminder-dialog";

interface ContactOption {
  id: string;
  firstName: string;
  lastName: string;
  primaryCompany: { id: string; name: string } | null;
}

interface CompanyOption {
  id: string;
  name: string;
}

interface ReminderButtonProps {
  contacts: ContactOption[];
  companies: CompanyOption[];
  defaultContactId?: string;
  defaultCompanyId?: string;
  label?: string;
  variant?: "default" | "outline" | "secondary";
  size?: "default" | "sm";
}

export function ReminderButton({
  contacts,
  companies,
  defaultContactId,
  defaultCompanyId,
  label = "Tạo nhắc nhở",
  variant = "default",
  size = "default",
}: ReminderButtonProps) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button
        variant={variant}
        size={size}
        onClick={() => setOpen(true)}
        className="gap-1"
      >
        <Plus className="h-4 w-4" />
        {label}
      </Button>
      <ReminderDialog
        open={open}
        onOpenChange={setOpen}
        contacts={contacts}
        companies={companies}
        defaultContactId={defaultContactId}
        defaultCompanyId={defaultCompanyId}
      />
    </>
  );
}
