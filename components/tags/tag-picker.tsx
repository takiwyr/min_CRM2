"use client";

import * as React from "react";
import { Plus, X } from "lucide-react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { TagPill } from "./tag-pill";
import { searchTags, upsertTag } from "@/lib/actions/tags";
import { toast } from "sonner";

export interface TagOption {
  id: string;
  name: string;
  color: string | null;
}

interface TagPickerProps {
  value: TagOption[];
  onChange: (next: TagOption[]) => void;
  initialOptions?: TagOption[];
  placeholder?: string;
  disabled?: boolean;
}

export function TagPicker({
  value,
  onChange,
  initialOptions = [],
  placeholder = "Thêm tag...",
  disabled,
}: TagPickerProps) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [options, setOptions] = React.useState<TagOption[]>(initialOptions);
  const [creating, startCreate] = React.useTransition();

  React.useEffect(() => {
    if (!open) return;
    const handle = setTimeout(async () => {
      try {
        const results = await searchTags(query);
        setOptions(results);
      } catch {
        // ignore
      }
    }, 150);
    return () => clearTimeout(handle);
  }, [query, open]);

  function toggle(option: TagOption) {
    const exists = value.some((t) => t.id === option.id);
    if (exists) {
      onChange(value.filter((t) => t.id !== option.id));
    } else {
      onChange([...value, option]);
    }
  }

  function remove(id: string) {
    onChange(value.filter((t) => t.id !== id));
  }

  function createTag(name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (value.some((t) => t.name.toLowerCase() === trimmed.toLowerCase())) return;
    startCreate(async () => {
      const result = await upsertTag({ name: trimmed, color: null });
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      const created: TagOption = { id: result.data.id, name: trimmed, color: null };
      onChange([...value, created]);
      setOptions((prev) => {
        if (prev.some((p) => p.id === created.id)) return prev;
        return [created, ...prev];
      });
      setQuery("");
    });
  }

  const trimmed = query.trim();
  const hasExactMatch = options.some(
    (o) => o.name.toLowerCase() === trimmed.toLowerCase()
  );

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {value.map((tag) => (
          <TagPill
            key={tag.id}
            name={tag.name}
            color={tag.color}
            onRemove={disabled ? undefined : () => remove(tag.id)}
          />
        ))}
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 gap-1 px-2 text-xs"
              disabled={disabled}
            >
              <Plus className="h-3 w-3" />
              {placeholder}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-72 p-0" align="start">
            <Command shouldFilter={false}>
              <CommandInput
                placeholder="Tìm hoặc tạo tag..."
                value={query}
                onValueChange={setQuery}
              />
              <CommandList>
                {options.length === 0 && trimmed === "" && (
                  <CommandEmpty>Chưa có tag. Nhập để tạo mới.</CommandEmpty>
                )}
                {options.length === 0 && trimmed !== "" && (
                  <CommandEmpty>Không có kết quả.</CommandEmpty>
                )}
                {options.length > 0 && (
                  <CommandGroup heading="Tags hiện có">
                    {options.map((opt) => {
                      const selected = value.some((t) => t.id === opt.id);
                      return (
                        <CommandItem
                          key={opt.id}
                          value={opt.name}
                          onSelect={() => toggle(opt)}
                        >
                          <span
                            aria-hidden
                            className="inline-block h-3 w-3 rounded-full border"
                            style={{ backgroundColor: opt.color ?? "transparent" }}
                          />
                          <span>{opt.name}</span>
                          {selected && (
                            <X className="ml-auto h-3 w-3 text-muted-foreground" />
                          )}
                        </CommandItem>
                      );
                    })}
                  </CommandGroup>
                )}
                {trimmed && !hasExactMatch && (
                  <CommandGroup heading="Tạo mới">
                    <CommandItem
                      value={`__create_${trimmed}`}
                      onSelect={() => createTag(trimmed)}
                      disabled={creating}
                    >
                      <Plus className="h-3 w-3" />
                      <span>Tạo "{trimmed}"</span>
                    </CommandItem>
                  </CommandGroup>
                )}
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
