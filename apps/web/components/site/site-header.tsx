import { buttonClasses } from "@gamehub/ui/forms/button";
import { LogoMark } from "@gamehub/ui/brand/logo-mark";
import { Wordmark } from "@gamehub/ui/brand/wordmark";
import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 bg-paper/92 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-content items-center justify-between px-4 sm:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-control"
          aria-label="GameHub home"
        >
          <LogoMark className="size-8" />
          <Wordmark className="text-xl" />
        </Link>
        <nav aria-label="Primary" className="flex items-center gap-1.5 sm:gap-2">
          <Link
            href="/join"
            className={buttonClasses("ghost", "md", "max-sm:hidden text-ink-2 hover:text-ink")}
          >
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
      <div aria-hidden="true" className="strip" />
    </header>
  );
}
