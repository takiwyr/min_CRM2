"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Building2, MessageCircle, Users } from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { globalSearch, type GlobalSearchResult } from "@/lib/actions/search";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<GlobalSearchResult>({
    companies: [],
    contacts: [],
    interactions: [],
  });
  const [pending, startTransition] = React.useTransition();

  React.useEffect(() => {
    if (!open) {
      setQuery("");
      setResults({ companies: [], contacts: [], interactions: [] });
    }
  }, [open]);

  React.useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length === 0) {
      setResults({ companies: [], contacts: [], interactions: [] });
      return;
    }
    const handle = setTimeout(() => {
      startTransition(async () => {
        try {
          const r = await globalSearch(trimmed);
          setResults(r);
        } catch {
          setResults({ companies: [], contacts: [], interactions: [] });
        }
      });
    }, 200);
    return () => clearTimeout(handle);
  }, [query]);

  function go(path: string) {
    onOpenChange(false);
    router.push(path);
  }

  const total =
    results.companies.length + results.contacts.length + results.interactions.length;

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput
        placeholder="Tìm doanh nghiệp, liên hệ, tương tác..."
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        {query.trim() === "" && (
          <CommandEmpty>Bắt đầu nhập để tìm kiếm.</CommandEmpty>
        )}
        {query.trim() !== "" && total === 0 && !pending && (
          <CommandEmpty>Không có kết quả nào.</CommandEmpty>
        )}
        {results.companies.length > 0 && (
          <CommandGroup heading="Doanh nghiệp">
            {results.companies.map((hit) => (
              <CommandItem
                key={`co-${hit.id}`}
                value={`co-${hit.id}-${hit.title}`}
                onSelect={() => go(`/companies/${hit.id}`)}
              >
                <Building2 className="h-4 w-4 text-muted-foreground" />
                <div className="flex flex-col">
                  <span>{hit.title}</span>
                  {hit.subtitle && (
                    <span className="text-xs text-muted-foreground">{hit.subtitle}</span>
                  )}
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        {results.contacts.length > 0 && (
          <>
            {results.companies.length > 0 && <CommandSeparator />}
            <CommandGroup heading="Liên hệ">
              {results.contacts.map((hit) => (
                <CommandItem
                  key={`ct-${hit.id}`}
                  value={`ct-${hit.id}-${hit.title}`}
                  onSelect={() => go(`/contacts/${hit.id}`)}
                >
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <div className="flex flex-col">
                    <span>{hit.title}</span>
                    {hit.subtitle && (
                      <span className="text-xs text-muted-foreground">{hit.subtitle}</span>
                    )}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}
        {results.interactions.length > 0 && (
          <>
            {(results.companies.length > 0 || results.contacts.length > 0) && (
              <CommandSeparator />
            )}
            <CommandGroup heading="Tương tác">
              {results.interactions.map((hit) => (
                <CommandItem
                  key={`it-${hit.id}`}
                  value={`it-${hit.id}-${hit.title}`}
                  onSelect={() => go(`/interactions`)}
                >
                  <MessageCircle className="h-4 w-4 text-muted-foreground" />
                  <div className="flex flex-col">
                    <span>{hit.title}</span>
                    {hit.subtitle && (
                      <span className="text-xs text-muted-foreground">{hit.subtitle}</span>
                    )}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
}
