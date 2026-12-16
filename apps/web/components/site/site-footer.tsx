import { LogoMark } from "@gamehub/ui/brand/logo-mark";
import { Wordmark } from "@gamehub/ui/brand/wordmark";
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-surface">
      <div aria-hidden="true" className="strip" />
      <div className="mx-auto flex max-w-content flex-col gap-5 px-4 py-8 text-sm text-ink-2 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <LogoMark className="size-5" />
            <Wordmark className="text-base" />
          </div>
          <p>Free to play, browser-only, and for adults 18 and over.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 font-semibold">
          <Link href="/join" className="hover:text-ink">
            Join room
          </Link>
          <Link href="/legal/terms" className="hover:text-ink">
            Terms
          </Link>
          <Link href="/legal/privacy" className="hover:text-ink">
            Privacy
          </Link>
          <Link href="/legal/credits" className="hover:text-ink">
            Credits
          </Link>
        </nav>
      </div>
    </footer>
  );
}
