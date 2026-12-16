import { LogoMark } from "@gamehub/ui/brand/logo-mark";
import { Wordmark } from "@gamehub/ui/brand/wordmark";
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-surface">
      <div className="mx-auto flex max-w-content flex-col gap-5 px-4 py-10 text-sm text-ink-2 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <LogoMark className="size-5" />
            <Wordmark className="text-base" />
          </div>
          <p>Free to play, browser-only, and for adults 18 and over.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 font-semibold">
          <Link href="/join" className="transition-colors hover:text-ink">
            Join room
          </Link>
          <Link href="/legal/terms" className="transition-colors hover:text-ink">
            Terms
          </Link>
          <Link href="/legal/privacy" className="transition-colors hover:text-ink">
            Privacy
          </Link>
          <Link href="/legal/credits" className="transition-colors hover:text-ink">
            Credits
          </Link>
        </nav>
      </div>
    </footer>
  );
}
