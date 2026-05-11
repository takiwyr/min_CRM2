"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ContactCreateSchema,
  DECISION_ROLES,
  DECISION_ROLE_LABEL,
  type ContactCreateInput,
  type DecisionRoleValue,
} from "@/lib/schemas/contact";
import { TagPicker, type TagOption } from "@/components/tags/tag-picker";
import { createContact, updateContact } from "@/lib/actions/contacts";

interface CompanyOption {
  id: string;
  name: string;
}

interface ContactFormProps {
  mode: "create" | "edit";
  contactId?: string;
  companies: CompanyOption[];
  initial?: {
    firstName: string;
    lastName: string;
    title: string | null;
    decisionRole: DecisionRoleValue | null;
    email: string | null;
    phone: string | null;
    linkedinUrl: string | null;
    birthday: string | null;
    notes: string | null;
    tags: TagOption[];
    companyLinks: {
      companyId: string;
      isPrimary: boolean;
      roleAtCo: string | null;
      startDate: string | null;
    }[];
  };
}

const EMPTY_INITIAL: ContactFormProps["initial"] = {
  firstName: "",
  lastName: "",
  title: "",
  decisionRole: null,
  email: "",
  phone: "",
  linkedinUrl: "",
  birthday: "",
  notes: "",
  tags: [],
  companyLinks: [],
};

const NONE_ROLE = "__NONE__";

export function ContactForm({
  mode,
  contactId,
  companies,
  initial,
}: ContactFormProps) {
  const router = useRouter();
  const seed = initial ?? EMPTY_INITIAL;
  const [tags, setTags] = React.useState<TagOption[]>(seed.tags);
  const [pending, startTransition] = React.useTransition();

  const form = useForm<ContactCreateInput>({
    resolver: zodResolver(ContactCreateSchema),
    defaultValues: {
      firstName: seed.firstName,
      lastName: seed.lastName,
      title: seed.title ?? "",
      decisionRole: seed.decisionRole ?? undefined,
      email: seed.email ?? "",
      phone: seed.phone ?? "",
      linkedinUrl: seed.linkedinUrl ?? "",
      birthday: seed.birthday ?? "",
      notes: seed.notes ?? "",
      tagIds: seed.tags.map((t) => t.id),
      companyLinks: seed.companyLinks.map((l) => ({
        companyId: l.companyId,
        isPrimary: l.isPrimary,
        roleAtCo: l.roleAtCo ?? "",
        startDate: l.startDate ?? "",
      })),
    },
  });

  const { fields, append, remove, update } = useFieldArray({
    control: form.control,
    name: "companyLinks",
  });

  function setPrimary(idx: number) {
    const links = form.getValues("companyLinks");
    links.forEach((link, i) => {
      update(i, { ...link, isPrimary: i === idx });
    });
  }

  function addLink() {
    const links = form.getValues("companyLinks");
    append({
      companyId: "",
      isPrimary: links.length === 0,
      roleAtCo: "",
      startDate: "",
    });
  }

  function removeLink(idx: number) {
    const links = form.getValues("companyLinks");
    const wasPrimary = links[idx]?.isPrimary;
    remove(idx);
    if (wasPrimary) {
      const remaining = form.getValues("companyLinks");
      if (remaining.length > 0) {
        update(0, { ...remaining[0], isPrimary: true });
      }
    }
  }

  function onSubmit(values: ContactCreateInput) {
    const payload = { ...values, tagIds: tags.map((t) => t.id) };
    startTransition(async () => {
      const result =
        mode === "edit" && contactId
          ? await updateContact({ ...payload, id: contactId })
          : await createContact(payload);
      if (!result.ok) {
        toast.error(result.message);
        if (result.fieldErrors) {
          for (const [key, messages] of Object.entries(result.fieldErrors)) {
            if (messages && messages.length > 0) {
              form.setError(key as keyof ContactCreateInput, {
                message: messages[0],
              });
            }
          }
        }
        return;
      }
      toast.success(mode === "edit" ? "Đã cập nhật" : "Đã tạo liên hệ");
      router.push(`/contacts/${result.data.id}`);
      router.refresh();
    });
  }

  const linksError = form.formState.errors.companyLinks;
  const linksRootMessage =
    linksError && "message" in linksError && typeof linksError.message === "string"
      ? linksError.message
      : null;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="lastName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Họ *</FormLabel>
                <FormControl>
                  <Input autoFocus placeholder="vd. Nguyễn" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="firstName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tên *</FormLabel>
                <FormControl>
                  <Input placeholder="vd. An" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Chức danh</FormLabel>
                <FormControl>
                  <Input placeholder="vd. CTO, Head of Sales" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="decisionRole"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Vai trò ra quyết định</FormLabel>
                <Select
                  value={field.value ?? NONE_ROLE}
                  onValueChange={(v) =>
                    field.onChange(v === NONE_ROLE ? undefined : v)
                  }
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value={NONE_ROLE}>Không xác định</SelectItem>
                    {DECISION_ROLES.map((r) => (
                      <SelectItem key={r} value={r}>
                        {DECISION_ROLE_LABEL[r]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    placeholder="name@example.com"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Điện thoại</FormLabel>
                <FormControl>
                  <Input placeholder="+84 ..." {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="linkedinUrl"
            render={({ field }) => (
              <FormItem>
                <FormLabel>LinkedIn</FormLabel>
                <FormControl>
                  <Input
                    type="url"
                    placeholder="https://linkedin.com/in/..."
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="birthday"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Sinh nhật</FormLabel>
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="space-y-2">
          <FormLabel>Tags</FormLabel>
          <TagPicker value={tags} onChange={setTags} />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <FormLabel className="text-base">Công ty liên kết</FormLabel>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addLink}
              className="gap-1"
            >
              <Plus className="h-4 w-4" />
              Thêm công ty
            </Button>
          </div>

          {linksRootMessage && (
            <p className="text-sm text-destructive">{linksRootMessage}</p>
          )}

          {fields.length === 0 ? (
            <Card className="p-4 text-center text-sm text-muted-foreground">
              Chưa liên kết với công ty nào. Bạn có thể thêm sau.
            </Card>
          ) : (
            <div className="space-y-3">
              {fields.map((row, idx) => (
                <Card key={row.id} className="space-y-3 p-4">
                  <div className="grid gap-3 sm:grid-cols-[1fr_1fr_140px_auto]">
                    <FormField
                      control={form.control}
                      name={`companyLinks.${idx}.companyId`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Công ty *</FormLabel>
                          <Select
                            value={field.value || ""}
                            onValueChange={field.onChange}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Chọn công ty" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {companies.length === 0 ? (
                                <div className="px-2 py-1.5 text-sm text-muted-foreground">
                                  Chưa có công ty nào
                                </div>
                              ) : (
                                companies.map((co) => (
                                  <SelectItem key={co.id} value={co.id}>
                                    {co.name}
                                  </SelectItem>
                                ))
                              )}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`companyLinks.${idx}.roleAtCo`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">
                            Vai trò tại công ty
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="vd. CTO"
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
                      name={`companyLinks.${idx}.startDate`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Bắt đầu</FormLabel>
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
                    <div className="flex items-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeLink(idx)}
                        aria-label="Xóa liên kết"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <Controller
                    control={form.control}
                    name={`companyLinks.${idx}.isPrimary`}
                    render={({ field }) => (
                      <label className="flex cursor-pointer items-center gap-2 text-sm">
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setPrimary(idx);
                            } else {
                              field.onChange(false);
                            }
                          }}
                        />
                        <span>Đặt là công ty chính</span>
                      </label>
                    )}
                  />
                </Card>
              ))}
            </div>
          )}
        </div>

        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Ghi chú (markdown)</FormLabel>
              <FormControl>
                <Textarea rows={6} placeholder="Ghi chú ngữ cảnh..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={pending}
          >
            Hủy
          </Button>
          <Button type="submit" disabled={pending}>
            {pending && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === "edit" ? "Lưu thay đổi" : "Tạo liên hệ"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
