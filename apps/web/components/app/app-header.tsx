import { LogoMark } from "@gamehub/ui/brand/logo-mark";
import { Wordmark } from "@gamehub/ui/brand/wordmark";
import Link from "next/link";
import { AppNav, MobileAppNav } from "./app-nav";
import { UserMenu } from "./user-menu";

export type HeaderUser = { username: string; email: string; image?: string | null | undefined };

export function AppHeader({ user }: { user: HeaderUser }) {
  return (
    <header className="sticky top-0 z-40 bg-surface/92 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-content items-center justify-between gap-4 px-4 sm:px-8">
        <Link
          href="/home"
          className="flex shrink-0 items-center gap-2.5 rounded-control"
          aria-label="GameHub home"
        >
          <LogoMark className="size-8" />
          <Wordmark className="text-xl" />
        </Link>
        <AppNav />
        <UserMenu username={user.username} email={user.email} image={user.image ?? null} />
      </div>
      <MobileAppNav />
      <div aria-hidden="true" className="strip" />
    </header>
  );
}
