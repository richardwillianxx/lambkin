import { NavLink } from "react-router-dom";

import type { NavItem } from "@/app/layouts/navigation";
import { cn } from "@/lib/utils";

export function SidebarNavLink({ item }: { item: NavItem }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        cn(
          "flex h-(--control-height-sm) items-center gap-3 rounded-xl px-3 text-sm font-medium text-sidebar-foreground transition-colors duration-150",
          "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
          isActive && "bg-sidebar-accent text-sidebar-accent-foreground",
        )
      }
    >
      <Icon className="size-(--icon-size)" />
      {item.label}
    </NavLink>
  );
}
