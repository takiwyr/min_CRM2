"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
  CompanyCreateSchema,
  COMPANY_STATUSES,
  COMPANY_STATUS_LABEL,
  type CompanyCreateInput,
  type CompanyStatusValue,
} from "@/lib/schemas/company";
import { TagPicker, type TagOption } from "@/components/tags/tag-picker";
import { createCompany, updateCompany } from "@/lib/actions/companies";

interface CompanyFormProps {
  mode: "create" | "edit";
  companyId?: string;
  initial?: {
    name: string;
    industry: string | null;
    website: string | null;
    phone: string | null;
    address: string | null;
    status: CompanyStatusValue;
    notes: string | null;
    tags: TagOption[];
  };
}

const EMPTY_INITIAL: CompanyFormProps["initial"] = {
  name: "",
  industry: "",
  website: "",
  phone: "",
  address: "",
  status: "ACTIVE",
  notes: "",
  tags: [],
};

export function CompanyForm({ mode, companyId, initial }: CompanyFormProps) {
  const router = useRouter();
  const seed = initial ?? EMPTY_INITIAL;
  const [tags, setTags] = React.useState<TagOption[]>(seed.tags);
  const [pending, startTransition] = React.useTransition();

  const form = useForm<CompanyCreateInput>({
    resolver: zodResolver(CompanyCreateSchema),
    defaultValues: {
      name: seed.name,
      industry: seed.industry ?? "",
      website: seed.website ?? "",
      phone: seed.phone ?? "",
      address: seed.address ?? "",
      status: seed.status,
      notes: seed.notes ?? "",
      tagIds: seed.tags.map((t) => t.id),
    },
  });

  function onSubmit(values: CompanyCreateInput) {
    const payload = { ...values, tagIds: tags.map((t) => t.id) };
    startTransition(async () => {
      const result =
        mode === "edit" && companyId
          ? await updateCompany({ ...payload, id: companyId })
          : await createCompany(payload);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success(mode === "edit" ? "Đã cập nhật" : "Đã tạo doanh nghiệp");
      router.push(`/companies/${result.data.id}`);
      router.refresh();
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tên doanh nghiệp *</FormLabel>
              <FormControl>
                <Input autoFocus placeholder="vd. Acme Corp" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="industry"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Ngành</FormLabel>
                <FormControl>
                  <Input placeholder="vd. SaaS, FinTech..." {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Status</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {COMPANY_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {COMPANY_STATUS_LABEL[s]}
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
            name="website"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Website</FormLabel>
                <FormControl>
                  <Input
                    type="url"
                    placeholder="https://acme.com"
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

        <FormField
          control={form.control}
          name="address"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Địa chỉ</FormLabel>
              <FormControl>
                <Input placeholder="Số nhà, đường, quận, thành phố" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="space-y-2">
          <FormLabel>Tags</FormLabel>
          <TagPicker value={tags} onChange={setTags} />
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
            {mode === "edit" ? "Lưu thay đổi" : "Tạo doanh nghiệp"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
