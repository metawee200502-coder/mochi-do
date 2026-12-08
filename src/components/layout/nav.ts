import type { IconName } from "@/components/ui/Icon";

export interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  /** Other paths that should light this item up. */
  match?: string[];
}

/** Desktop sidebar (design: Web sidebar). */
export const sidebarNav: NavItem[] = [
  { href: "/dashboard", label: "แดชบอร์ด", icon: "home", match: ["/tasks"] },
  { href: "/calendar", label: "ปฏิทิน", icon: "calendar" },
  { href: "/reports", label: "รายงาน", icon: "chart" },
  { href: "/notifications", label: "การแจ้งเตือน", icon: "bell" },
  { href: "/settings", label: "ตั้งค่า", icon: "settings" },
];

/** Shown only to admins (sidebar, and a card on the settings page for phones). */
export const adminNav: NavItem = { href: "/admin", label: "แอดมิน", icon: "users" };

/** Phone tab bar (design: TabBar, 5 tabs). */
export const tabNav: NavItem[] = [
  { href: "/dashboard", label: "หน้าแรก", icon: "home" },
  { href: "/tasks", label: "งาน", icon: "list" },
  { href: "/calendar", label: "ปฏิทิน", icon: "calendar" },
  { href: "/reports", label: "สรุป", icon: "chart" },
  { href: "/settings", label: "โปรไฟล์", icon: "user" },
];

export function isActive(item: NavItem, pathname: string): boolean {
  return [item.href, ...(item.match ?? [])].some((p) => pathname === p || pathname.startsWith(`${p}/`));
}
