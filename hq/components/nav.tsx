"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Mic2,
  Plane,
  CheckSquare,
  Bell,
  Calendar,
  MessageSquare,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/",          label: "Briefing",  icon: LayoutDashboard },
  { href: "/shows",     label: "Shows",     icon: Mic2 },
  { href: "/travel",    label: "Travel",    icon: Plane },
  { href: "/tasks",     label: "Tasks",     icon: CheckSquare },
  { href: "/reminders", label: "Reminders", icon: Bell },
  { href: "/calendar",  label: "Calendar",  icon: Calendar },
  { href: "/chat",      label: "Chat HQ",   icon: MessageSquare },
];

export function Nav() {
  const pathname = usePathname();

  return (
    <nav className="w-56 flex-shrink-0 flex flex-col h-screen sticky top-0 border-r border-zinc-800 bg-zinc-950/80 backdrop-blur-xl">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-violet-600/20 border border-violet-500/30 flex items-center justify-center">
            <span className="text-sm font-black text-violet-400">HQ</span>
          </div>
          <div>
            <div className="text-sm font-semibold text-zinc-100">HQ</div>
            <div className="text-xs text-zinc-500">Chief of Staff</div>
          </div>
        </div>
      </div>

      {/* Nav links */}
      <div className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
                isActive
                  ? "bg-violet-600/15 text-violet-300 border border-violet-500/20"
                  : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60"
              )}
            >
              <Icon className={cn("w-4 h-4", isActive ? "text-violet-400" : "")} />
              {label}
            </Link>
          );
        })}
      </div>

      {/* Bottom user area */}
      <div className="px-3 pb-4 border-t border-zinc-800 pt-4">
        <Link
          href="/api/auth/signout"
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/60 transition-colors"
        >
          <div className="w-4 h-4 rounded-full bg-violet-600/40 flex-shrink-0" />
          Finnuh
        </Link>
      </div>
    </nav>
  );
}
