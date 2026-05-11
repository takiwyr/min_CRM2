"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LogInteractionDialog } from "./log-interaction-dialog";

interface ContactOption {
  id: string;
  firstName: string;
  lastName: string;
  title: string | null;
  primaryCompany: { id: string; name: string } | null;
}

interface CompanyOption {
  id: string;
  name: string;
}

interface LogInteractionButtonProps {
  contacts: ContactOption[];
  companies: CompanyOption[];
  defaultContactId?: string;
  defaultCompanyId?: string;
  label?: string;
  variant?: "default" | "outline" | "secondary";
  size?: "default" | "sm";
}

export function LogInteractionButton({
  contacts,
  companies,
  defaultContactId,
  defaultCompanyId,
  label = "Ghi log tương tác",
  variant = "default",
  size = "default",
}: LogInteractionButtonProps) {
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
      <LogInteractionDialog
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
