import { LogoMark } from "@gamehub/ui/brand/logo-mark";
import { Wordmark } from "@gamehub/ui/brand/wordmark";
import Link from "next/link";
import { AppNav, MobileAppNav } from "./app-nav";
import { UserMenu } from "./user-menu";

export type HeaderUser = { username: string; email: string; image?: string | null | undefined };

export function AppHeader({ user }: { user: HeaderUser }) {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-content items-center justify-between gap-4 px-4 sm:px-8 md:h-16">
          <Link
            href="/home"
            className="flex shrink-0 items-center gap-2.5 rounded-control"
            aria-label="GameHub home"
          >
            <LogoMark className="size-7 sm:size-8" />
            <Wordmark className="text-lg sm:text-xl" />
          </Link>
          <AppNav />
          <UserMenu username={user.username} email={user.email} image={user.image ?? null} />
        </div>
      </header>
      <MobileAppNav />
    </>
  );
}
