import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface TagPillProps {
  name: string;
  color?: string | null;
  onRemove?: () => void;
  className?: string;
  size?: "sm" | "md";
}

function getContrastingTextColor(hex: string | null | undefined): string {
  if (!hex) return "inherit";
  const cleaned = hex.replace("#", "");
  const expanded =
    cleaned.length === 3
      ? cleaned
          .split("")
          .map((c) => c + c)
          .join("")
      : cleaned;
  if (expanded.length !== 6) return "inherit";
  const r = parseInt(expanded.slice(0, 2), 16);
  const g = parseInt(expanded.slice(2, 4), 16);
  const b = parseInt(expanded.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? "#0f172a" : "#ffffff";
}

export function TagPill({
  name,
  color,
  onRemove,
  className,
  size = "sm",
}: TagPillProps) {
  const bg = color ?? "hsl(var(--muted))";
  const fg = color ? getContrastingTextColor(color) : "hsl(var(--muted-foreground))";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-transparent font-medium",
        size === "sm" ? "h-5 px-2 text-xs" : "h-6 px-2.5 text-xs",
        className
      )}
      style={{ backgroundColor: bg, color: fg }}
    >
      <span className="truncate max-w-[10rem]">{name}</span>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Bỏ tag ${name}`}
          className="rounded-full opacity-70 hover:opacity-100"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </span>
  );
}
