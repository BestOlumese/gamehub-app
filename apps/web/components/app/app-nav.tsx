"use client";

import { Gamepad2, Medal, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { usePresence } from "@/lib/presence/store";

const LINKS = [
  { href: "/home", label: "Games", icon: Gamepad2, match: (p: string) => p.startsWith("/home") },
  {
    href: "/friends",
    label: "Friends",
    icon: Users,
    match: (p: string) => p.startsWith("/friends"),
  },
  {
    href: "/leaderboards",
    label: "Ranks",
    full: "Leaderboards",
    icon: Medal,
    match: (p: string) => p.startsWith("/leaderboards"),
  },
  {
    href: "/t/new",
    label: "Tournaments",
    icon: Trophy,
    match: (p: string) => p.startsWith("/t"),
  },
] as const;

export function AppNav() {
  const pathname = usePathname() ?? "";
  const requests = usePresence((s) => s.requests);

  return (
    <nav
      aria-label="Main navigation"
      className="hidden items-center gap-0.5 rounded-full border border-line bg-paper p-1 md:flex"
    >
      {LINKS.map((item) => {
        const active = item.match(pathname);
        const badge = item.href === "/friends" && requests > 0 ? requests : 0;
        const label = "full" in item ? item.full : item.label;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-[background-color,color,box-shadow] duration-(--dur-press) ${
              active
                ? "bg-surface text-ink shadow-sm"
                : "text-ink-2 hover:bg-surface/60 hover:text-ink"
            }`}
          >
            <item.icon
              size={15}
              aria-hidden="true"
              className={active ? "text-brand" : "text-ink-3"}
            />
            <span>{label}</span>
            {badge ? (
              <span className="rounded-full bg-accent px-1.5 py-px text-[11px] font-bold text-ink tabular-nums">
                {badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileAppNav() {
  const pathname = usePathname() ?? "";
  const requests = usePresence((s) => s.requests);

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-surface/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden"
    >
      {LINKS.map((item) => {
        const active = item.match(pathname);
        const badge = item.href === "/friends" && requests > 0 ? requests : 0;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`relative flex flex-col items-center justify-center gap-1 rounded-control py-1 text-[11px] font-semibold transition-colors duration-(--dur-press) ${
              active ? "text-brand-strong" : "text-ink-2 hover:text-ink"
            }`}
          >
            <span
              className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                active ? "bg-brand-soft text-brand-strong" : ""
              }`}
            >
              <item.icon size={17} aria-hidden="true" />
            </span>
            <span className="truncate leading-none">{item.label}</span>
            {badge ? (
              <span
                aria-label={`${badge} pending`}
                className="absolute top-1 right-4 size-2 rounded-full bg-accent ring-2 ring-surface"
              />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
