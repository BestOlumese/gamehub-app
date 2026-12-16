import { buttonClasses } from "@gamehub/ui/forms/button";
import { LogoMark } from "@gamehub/ui/brand/logo-mark";
import { Wordmark } from "@gamehub/ui/brand/wordmark";
import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/88 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-content items-center justify-between gap-4 px-4 sm:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-control"
          aria-label="GameHub home"
        >
          <LogoMark className="size-8" />
          <Wordmark className="text-xl" />
        </Link>
        <nav
          aria-label="Sections"
          className="hidden items-center gap-1 text-sm font-semibold text-ink-2 md:flex"
        >
          <Link
            href="/#games"
            className="rounded-control px-3 py-2 transition-colors hover:bg-surface-2 hover:text-ink"
          >
            Games
          </Link>
          <Link
            href="/#how-it-works"
            className="rounded-control px-3 py-2 transition-colors hover:bg-surface-2 hover:text-ink"
          >
            How it works
          </Link>
          <Link
            href="/#faq"
            className="rounded-control px-3 py-2 transition-colors hover:bg-surface-2 hover:text-ink"
          >
            FAQ
          </Link>
        </nav>
        <nav aria-label="Primary" className="flex items-center gap-2">
          <Link href="/join" className={buttonClasses("ghost", "md", "max-sm:hidden")}>
            Join room
          </Link>
          <Link href="/login" className={buttonClasses("secondary", "md")}>
            Log in
          </Link>
          <Link href="/signup" className={buttonClasses("primary", "md", "max-sm:hidden")}>
            Play free
          </Link>
        </nav>
      </div>
    </header>
  );
}
