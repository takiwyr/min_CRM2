"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Check, ChevronsUpDown } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  ReminderCreateSchema,
  type ReminderCreateInput,
} from "@/lib/schemas/reminder";
import { createReminder, updateReminder } from "@/lib/actions/reminders";
import { cn } from "@/lib/utils";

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

interface InitialValues {
  id?: string;
  title?: string;
  notes?: string | null;
  dueDate?: string;
  contactId?: string | null;
  companyId?: string | null;
}

interface ReminderDialogProps {
  contacts: ContactOption[];
  companies: CompanyOption[];
  mode?: "create" | "edit";
  initial?: InitialValues;
  defaultContactId?: string;
  defaultCompanyId?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
}

function todayDateString() {
  const d = new Date();
  const tzOff = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - tzOff).toISOString().slice(0, 10);
}

function dateToInputValue(d: string | undefined) {
  if (!d) return todayDateString();
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return todayDateString();
  return dt.toISOString().slice(0, 10);
}

export function ReminderDialog({
  contacts,
  companies,
  mode = "create",
  initial,
  defaultContactId,
  defaultCompanyId,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  trigger,
}: ReminderDialogProps) {
  const router = useRouter();
  const [internalOpen, setInternalOpen] = React.useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = controlledOnOpenChange ?? setInternalOpen;
  const [pending, startTransition] = React.useTransition();
  const [contactPickerOpen, setContactPickerOpen] = React.useState(false);
  const [companyPickerOpen, setCompanyPickerOpen] = React.useState(false);

  const buildDefaults = React.useCallback((): ReminderCreateInput => ({
    title: initial?.title ?? "",
    notes: initial?.notes ?? "",
    dueDate: dateToInputValue(initial?.dueDate),
    contactId: initial?.contactId ?? defaultContactId ?? undefined,
    companyId: initial?.companyId ?? defaultCompanyId ?? undefined,
  }), [initial, defaultContactId, defaultCompanyId]);

  const form = useForm<ReminderCreateInput>({
    resolver: zodResolver(ReminderCreateSchema),
    defaultValues: buildDefaults(),
  });

  React.useEffect(() => {
    if (open) form.reset(buildDefaults());
  }, [open, buildDefaults, form]);

  const watchedContactId = form.watch("contactId");
  const watchedCompanyId = form.watch("companyId");

  const selectedContact = React.useMemo(
    () => contacts.find((c) => c.id === watchedContactId) ?? null,
    [contacts, watchedContactId]
  );
  const selectedCompany = React.useMemo(
    () => companies.find((c) => c.id === watchedCompanyId) ?? null,
    [companies, watchedCompanyId]
  );

  function onContactChange(id: string | undefined) {
    form.setValue("contactId", id);
    if (id) {
      const contact = contacts.find((c) => c.id === id);
      const currentCompany = form.getValues("companyId");
      if (contact?.primaryCompany && !currentCompany) {
        form.setValue("companyId", contact.primaryCompany.id);
      }
    }
  }

  function onSubmit(values: ReminderCreateInput) {
    startTransition(async () => {
      const result =
        mode === "edit" && initial?.id
          ? await updateReminder({ id: initial.id, ...values })
          : await createReminder(values);
      if (!result.ok) {
        toast.error(result.message);
        if (result.fieldErrors) {
          for (const [key, messages] of Object.entries(result.fieldErrors)) {
            if (messages && messages.length > 0) {
              form.setError(key as keyof ReminderCreateInput, {
                message: messages[0],
              });
            }
          }
        }
        return;
      }
      toast.success(mode === "edit" ? "Đã cập nhật nhắc nhở" : "Đã tạo nhắc nhở");
      setOpen(false);
      router.refresh();
    });
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLFormElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      form.handleSubmit(onSubmit)();
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {mode === "edit" ? "Sửa nhắc nhở" : "Tạo nhắc nhở"}
          </DialogTitle>
          <DialogDescription>
            Đặt nhắc nhở để giữ liên hệ đều đặn.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            onKeyDown={handleKeyDown}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Việc cần làm *</FormLabel>
                  <FormControl>
                    <Input
                      autoFocus
                      placeholder="vd. Gửi đề xuất cho team"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="dueDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Đến hạn *</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <FormItem>
                <FormLabel>Liên hệ</FormLabel>
                <Popover
                  open={contactPickerOpen}
                  onOpenChange={setContactPickerOpen}
                >
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      role="combobox"
                      className="w-full justify-between font-normal"
                    >
                      <span className="truncate">
                        {selectedContact
                          ? `${selectedContact.lastName} ${selectedContact.firstName}`
                          : "Chọn liên hệ..."}
                      </span>
                      <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                    <Command>
                      <CommandInput placeholder="Tìm liên hệ..." />
                      <CommandList>
                        <CommandEmpty>Không tìm thấy liên hệ.</CommandEmpty>
                        <CommandGroup>
                          <CommandItem
                            value="__none__"
                            onSelect={() => {
                              onContactChange(undefined);
                              setContactPickerOpen(false);
                            }}
                          >
                            <span className="text-muted-foreground">— Bỏ chọn —</span>
                          </CommandItem>
                          {contacts.map((c) => (
                            <CommandItem
                              key={c.id}
                              value={`${c.lastName} ${c.firstName} ${c.primaryCompany?.name ?? ""}`}
                              onSelect={() => {
                                onContactChange(c.id);
                                setContactPickerOpen(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "h-4 w-4",
                                  watchedContactId === c.id
                                    ? "opacity-100"
                                    : "opacity-0"
                                )}
                              />
                              <div className="flex min-w-0 flex-col">
                                <span className="truncate">
                                  {c.lastName} {c.firstName}
                                </span>
                                {c.primaryCompany && (
                                  <span className="truncate text-xs text-muted-foreground">
                                    {c.primaryCompany.name}
                                  </span>
                                )}
                              </div>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                {form.formState.errors.contactId && (
                  <p className="text-sm font-medium text-destructive">
                    {form.formState.errors.contactId.message as string}
                  </p>
                )}
              </FormItem>

              <FormItem>
                <FormLabel>Doanh nghiệp</FormLabel>
                <Popover
                  open={companyPickerOpen}
                  onOpenChange={setCompanyPickerOpen}
                >
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      role="combobox"
                      className="w-full justify-between font-normal"
                    >
                      <span className="truncate">
                        {selectedCompany
                          ? selectedCompany.name
                          : "Chọn doanh nghiệp..."}
                      </span>
                      <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                    <Command>
                      <CommandInput placeholder="Tìm doanh nghiệp..." />
                      <CommandList>
                        <CommandEmpty>Không tìm thấy doanh nghiệp.</CommandEmpty>
                        <CommandGroup>
                          <CommandItem
                            value="__none__"
                            onSelect={() => {
                              form.setValue("companyId", undefined);
                              setCompanyPickerOpen(false);
                            }}
                          >
                            <span className="text-muted-foreground">— Bỏ chọn —</span>
                          </CommandItem>
                          {companies.map((c) => (
                            <CommandItem
                              key={c.id}
                              value={c.name}
                              onSelect={() => {
                                form.setValue("companyId", c.id);
                                setCompanyPickerOpen(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "h-4 w-4",
                                  watchedCompanyId === c.id
                                    ? "opacity-100"
                                    : "opacity-0"
                                )}
                              />
                              <span className="truncate">{c.name}</span>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </FormItem>
            </div>

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Ghi chú</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={3}
                      placeholder="Bối cảnh, link, agenda..."
                      {...field}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={pending}
              >
                Hủy
              </Button>
              <Button type="submit" disabled={pending}>
                {pending && <Loader2 className="h-4 w-4 animate-spin" />}
                {mode === "edit" ? "Lưu" : "Tạo nhắc nhở"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
