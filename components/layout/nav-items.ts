import {
  LayoutDashboard,
  Building2,
  Users,
  MessageCircle,
  Bell,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  shortcut?: string;
}

export const NAV_ITEMS: NavItem[] = [
  { title: "Dashboard", href: "/", icon: LayoutDashboard, shortcut: "g d" },
  { title: "Doanh nghiệp", href: "/companies", icon: Building2, shortcut: "g c" },
  { title: "Liên hệ", href: "/contacts", icon: Users, shortcut: "g p" },
  { title: "Tương tác", href: "/interactions", icon: MessageCircle },
  { title: "Nhắc nhở", href: "/reminders", icon: Bell },
  { title: "Settings", href: "/settings", icon: Settings },
];
