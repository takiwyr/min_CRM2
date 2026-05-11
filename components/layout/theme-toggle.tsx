"use client";

import { Moon, Sun, Monitor } from "lucide-react";
import { useTheme } from "next-themes";
import {
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

export function ThemeMenuItems() {
  const { setTheme, theme } = useTheme();
  return (
    <>
      <DropdownMenuLabel>Giao diện</DropdownMenuLabel>
      <DropdownMenuItem onClick={() => setTheme("light")}>
        <Sun className="h-4 w-4" />
        <span>Sáng</span>
        {theme === "light" && <span className="ml-auto text-xs">✓</span>}
      </DropdownMenuItem>
      <DropdownMenuItem onClick={() => setTheme("dark")}>
        <Moon className="h-4 w-4" />
        <span>Tối</span>
        {theme === "dark" && <span className="ml-auto text-xs">✓</span>}
      </DropdownMenuItem>
      <DropdownMenuItem onClick={() => setTheme("system")}>
        <Monitor className="h-4 w-4" />
        <span>Theo hệ thống</span>
        {theme === "system" && <span className="ml-auto text-xs">✓</span>}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
    </>
  );
}
