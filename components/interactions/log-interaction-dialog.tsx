"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Phone, Mail, Calendar, FileText, MessageSquare, CalendarDays, Check, ChevronsUpDown } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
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
  InteractionCreateSchema,
  INTERACTION_TYPES,
  INTERACTION_TYPE_LABEL,
  type InteractionTypeValue,
  type InteractionCreateInput,
  type InteractionUpdateInput,
} from "@/lib/schemas/interaction";
import { logInteraction, updateInteraction } from "@/lib/actions/interactions";
import { cn } from "@/lib/utils";

const TYPE_ICON: Record<InteractionTypeValue, React.ComponentType<{ className?: string }>> = {
  CALL: Phone,
  EMAIL: Mail,
  MEETING: Calendar,
  NOTE: FileText,
  MESSAGE: MessageSquare,
  EVENT: CalendarDays,
};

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

interface InitialValues {
  id?: string;
  type?: InteractionTypeValue;
  occurredAt?: string;
  subject?: string;
  summary?: string | null;
  nextSteps?: string | null;
  contactId?: string | null;
  companyId?: string | null;
}

interface LogInteractionDialogProps {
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

function toLocalInputValue(date: Date) {
  const tzOff = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - tzOff).toISOString().slice(0, 16);
}

export function LogInteractionDialog({
  contacts,
  companies,
  mode = "create",
  initial,
  defaultContactId,
  defaultCompanyId,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  trigger,
}: LogInteractionDialogProps) {
  const router = useRouter();
  const [internalOpen, setInternalOpen] = React.useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = controlledOnOpenChange ?? setInternalOpen;

  const [pending, startTransition] = React.useTransition();
  const [contactPickerOpen, setContactPickerOpen] = React.useState(false);
  const [companyPickerOpen, setCompanyPickerOpen] = React.useState(false);

  const buildDefaults = React.useCallback((): InteractionCreateInput => {
    const occurred = initial?.occurredAt
      ? toLocalInputValue(new Date(initial.occurredAt))
      : toLocalInputValue(new Date());
    return {
      type: initial?.type ?? "CALL",
      occurredAt: occurred,
      subject: initial?.subject ?? "",
      summary: initial?.summary ?? "",
      nextSteps: initial?.nextSteps ?? "",
      contactId: initial?.contactId ?? defaultContactId ?? undefined,
      companyId: initial?.companyId ?? defaultCompanyId ?? undefined,
      createReminder: false,
      reminderDueDate: undefined,
    };
  }, [initial, defaultContactId, defaultCompanyId]);

  const form = useForm<InteractionCreateInput>({
    resolver: zodResolver(InteractionCreateSchema),
    defaultValues: buildDefaults(),
  });

  React.useEffect(() => {
    if (open) form.reset(buildDefaults());
  }, [open, buildDefaults, form]);

  const watchedContactId = form.watch("contactId");
  const watchedCompanyId = form.watch("companyId");
  const watchedType = form.watch("type");
  const watchedCreateReminder = form.watch("createReminder");

  const selectedContact = React.useMemo(
    () => contacts.find((c) => c.id === watchedContactId) ?? null,
    [contacts, watchedContactId]
  );
  const selectedCompany = React.useMemo(
    () => companies.find((c) => c.id === watchedCompanyId) ?? null,
    [companies, watchedCompanyId]
  );

  function onContactChange(id: string | undefined) {
    form.setValue("contactId", id, { shouldValidate: false });
    if (id) {
      const contact = contacts.find((c) => c.id === id);
      const currentCompany = form.getValues("companyId");
      if (contact?.primaryCompany && !currentCompany) {
        form.setValue("companyId", contact.primaryCompany.id, {
          shouldValidate: false,
        });
      }
    }
  }

  function onSubmit(values: InteractionCreateInput) {
    startTransition(async () => {
      const result =
        mode === "edit" && initial?.id
          ? await updateInteraction({
              id: initial.id,
              type: values.type,
              occurredAt: values.occurredAt,
              subject: values.subject,
              summary: values.summary,
              nextSteps: values.nextSteps,
              contactId: values.contactId,
              companyId: values.companyId,
            } satisfies InteractionUpdateInput)
          : await logInteraction(values);
      if (!result.ok) {
        toast.error(result.message);
        if (result.fieldErrors) {
          for (const [key, messages] of Object.entries(result.fieldErrors)) {
            if (messages && messages.length > 0) {
              form.setError(key as keyof InteractionCreateInput, {
                message: messages[0],
              });
            }
          }
        }
        return;
      }
      toast.success(mode === "edit" ? "Đã cập nhật tương tác" : "Đã ghi log tương tác");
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
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {mode === "edit" ? "Sửa tương tác" : "Ghi log tương tác"}
          </DialogTitle>
          <DialogDescription>
            Ghi lại cuộc trao đổi để giữ context cho lần liên hệ sau.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            onKeyDown={handleKeyDown}
            className="space-y-4"
          >
            <div>
              <FormLabel>Loại</FormLabel>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {INTERACTION_TYPES.map((t) => {
                  const Icon = TYPE_ICON[t];
                  const active = watchedType === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => form.setValue("type", t)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm transition-colors",
                        active
                          ? "border-primary bg-primary/10 text-foreground"
                          : "bg-background hover:bg-accent"
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {INTERACTION_TYPE_LABEL[t]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="occurredAt"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Thời gian *</FormLabel>
                    <FormControl>
                      <Input type="datetime-local" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="subject"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tiêu đề *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="vd. Demo sản phẩm cho team kỹ thuật"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormItem>
                <FormLabel>Liên hệ</FormLabel>
                <Popover open={contactPickerOpen} onOpenChange={setContactPickerOpen}>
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
                                  watchedContactId === c.id ? "opacity-100" : "opacity-0"
                                )}
                              />
                              <div className="flex min-w-0 flex-col">
                                <span className="truncate">
                                  {c.lastName} {c.firstName}
                                </span>
                                <span className="truncate text-xs text-muted-foreground">
                                  {[c.title, c.primaryCompany?.name].filter(Boolean).join(" · ") || "—"}
                                </span>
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
                <Popover open={companyPickerOpen} onOpenChange={setCompanyPickerOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      role="combobox"
                      className="w-full justify-between font-normal"
                    >
                      <span className="truncate">
                        {selectedCompany ? selectedCompany.name : "Chọn doanh nghiệp..."}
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
                                  watchedCompanyId === c.id ? "opacity-100" : "opacity-0"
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
              name="summary"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tóm tắt (markdown)</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={4}
                      placeholder="Nội dung chính, quyết định, bối cảnh..."
                      {...field}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="nextSteps"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Bước tiếp theo</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={2}
                      placeholder="vd. Gửi đề xuất ngày T+3, gọi lại tuần sau..."
                      {...field}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {mode === "create" && (
              <div className="rounded-md border bg-muted/30 p-3">
                <Controller
                  control={form.control}
                  name="createReminder"
                  render={({ field }) => (
                    <label className="flex cursor-pointer items-center gap-2 text-sm">
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={(c) => field.onChange(c === true)}
                      />
                      <span>Tạo nhắc nhở từ &quot;Bước tiếp theo&quot;</span>
                    </label>
                  )}
                />
                {watchedCreateReminder && (
                  <FormField
                    control={form.control}
                    name="reminderDueDate"
                    render={({ field }) => (
                      <FormItem className="mt-2">
                        <FormLabel className="text-xs">Đến hạn</FormLabel>
                        <FormControl>
                          <Input
                            type="date"
                            {...field}
                            value={field.value ?? ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              </div>
            )}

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
                {mode === "edit" ? "Lưu" : "Ghi log"}
                <kbd className="ml-1 hidden rounded bg-primary-foreground/10 px-1 text-[10px] sm:inline">
                  ⌘↵
                </kbd>
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
