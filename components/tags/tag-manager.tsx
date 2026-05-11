"use client";

import * as React from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TagPill } from "./tag-pill";
import { upsertTag, deleteTag } from "@/lib/actions/tags";

export interface TagRow {
  id: string;
  name: string;
  color: string | null;
  _count: { companies: number; contacts: number };
}

const PRESET_COLORS = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#06b6d4",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#64748b",
];

interface TagFormState {
  open: boolean;
  mode: "create" | "edit";
  id?: string;
  name: string;
  color: string | null;
}

interface TagManagerProps {
  initialTags: TagRow[];
}

export function TagManager({ initialTags }: TagManagerProps) {
  const [tags, setTags] = React.useState<TagRow[]>(initialTags);
  const [form, setForm] = React.useState<TagFormState>({
    open: false,
    mode: "create",
    name: "",
    color: null,
  });
  const [pending, startTransition] = React.useTransition();
  const [deleting, setDeleting] = React.useState<string | null>(null);

  function openCreate() {
    setForm({ open: true, mode: "create", name: "", color: null });
  }
  function openEdit(tag: TagRow) {
    setForm({
      open: true,
      mode: "edit",
      id: tag.id,
      name: tag.name,
      color: tag.color,
    });
  }
  function close() {
    setForm((f) => ({ ...f, open: false }));
  }

  function submit() {
    const trimmed = form.name.trim();
    if (!trimmed) {
      toast.error("Tên tag không được trống");
      return;
    }
    startTransition(async () => {
      const result = await upsertTag({
        id: form.mode === "edit" ? form.id : undefined,
        name: trimmed,
        color: form.color,
      });
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      const newId = result.data.id;
      setTags((prev) => {
        const exists = prev.some((t) => t.id === newId);
        if (exists) {
          return prev.map((t) =>
            t.id === newId ? { ...t, name: trimmed, color: form.color } : t
          );
        }
        return [
          ...prev,
          { id: newId, name: trimmed, color: form.color, _count: { companies: 0, contacts: 0 } },
        ].sort((a, b) => a.name.localeCompare(b.name));
      });
      toast.success(form.mode === "edit" ? "Đã cập nhật tag" : "Đã tạo tag");
      close();
    });
  }

  function handleDelete(tag: TagRow) {
    if (!confirm(`Xóa tag "${tag.name}"? Tất cả liên kết sẽ bị gỡ.`)) return;
    setDeleting(tag.id);
    startTransition(async () => {
      const result = await deleteTag({ id: tag.id });
      if (!result.ok) {
        toast.error(result.message);
        setDeleting(null);
        return;
      }
      setTags((prev) => prev.filter((t) => t.id !== tag.id));
      toast.success("Đã xóa tag");
      setDeleting(null);
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Tags</h2>
          <p className="text-sm text-muted-foreground">
            Tạo, đổi tên và đổi màu tag dùng cho doanh nghiệp & liên hệ.
          </p>
        </div>
        <Button onClick={openCreate} size="sm" className="gap-1">
          <Plus className="h-4 w-4" />
          Tag mới
        </Button>
      </div>

      {tags.length === 0 ? (
        <p className="rounded-md border bg-muted/30 p-6 text-center text-sm text-muted-foreground">
          Chưa có tag nào. Tạo tag đầu tiên để bắt đầu phân loại.
        </p>
      ) : (
        <ul className="divide-y rounded-md border bg-background">
          {tags.map((tag) => (
            <li key={tag.id} className="flex items-center gap-3 px-4 py-3">
              <TagPill name={tag.name} color={tag.color} size="md" />
              <span className="text-xs text-muted-foreground">
                {tag._count.companies} doanh nghiệp · {tag._count.contacts} liên hệ
              </span>
              <div className="ml-auto flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Sửa ${tag.name}`}
                  onClick={() => openEdit(tag)}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Xóa ${tag.name}`}
                  onClick={() => handleDelete(tag)}
                  disabled={deleting === tag.id}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={form.open} onOpenChange={(o) => !o && close()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {form.mode === "edit" ? "Sửa tag" : "Tạo tag mới"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="tag-name">Tên</Label>
              <Input
                id="tag-name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="vd. enterprise, warm, prospect..."
                autoFocus
              />
            </div>
            <div className="space-y-2">
              <Label>Màu</Label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, color: null }))}
                  className="h-7 rounded-md border px-2 text-xs"
                  aria-pressed={form.color === null}
                >
                  Mặc định
                </button>
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, color: c }))}
                    className="h-7 w-7 rounded-full border ring-offset-2 transition-all data-[active=true]:ring-2 data-[active=true]:ring-ring"
                    style={{ backgroundColor: c }}
                    data-active={form.color === c}
                    aria-label={`Chọn ${c}`}
                  />
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Xem trước</Label>
              <TagPill name={form.name || "tag"} color={form.color} size="md" />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={close} disabled={pending}>
              Hủy
            </Button>
            <Button type="button" onClick={submit} disabled={pending}>
              {pending ? "Đang lưu..." : "Lưu"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
