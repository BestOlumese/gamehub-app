import { LogoMark } from "@gamehub/ui/brand/logo-mark";
import { Wordmark } from "@gamehub/ui/brand/wordmark";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArtImage } from "@/components/site/art-image";

type AuthShellProps = {
  /** Line on the green brand panel (laptop and up). */
  panelLine: string;
  panelSub?: string;
  children: ReactNode;
};

/** Split screen: form on the left, brand panel on the right. Phones get the form only. */
export function AuthShell({ panelLine, panelSub, children }: AuthShellProps) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex min-h-dvh flex-col bg-paper px-4 sm:px-10 lg:bg-surface">
        <header className="py-5">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-control"
            aria-label="GameHub home"
          >
            <LogoMark className="size-8" />
            <Wordmark className="text-xl" />
          </Link>
        </header>
        <main className="flex flex-1 items-center justify-center py-6">
          <div className="w-full max-w-[400px] rounded-[24px] border border-line bg-surface p-6 shadow-md sm:p-8 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
            {children}
          </div>
        </main>
        <footer className="flex justify-center gap-6 py-5 text-sm text-ink-2">
          <Link href="/legal/terms" className="transition-colors hover:text-ink">
            Terms
          </Link>
          <Link href="/legal/privacy" className="transition-colors hover:text-ink">
            Privacy
          </Link>
        </footer>
      </div>

      <aside
        className="relative hidden overflow-hidden border-l border-brand-strong/20 bg-brand lg:block"
        aria-hidden="true"
      >
        <div className="absolute inset-0 bg-ankara-brand opacity-30" />
        <div className="absolute inset-0 bg-[radial-gradient(closest-side,var(--color-brand)_50%,transparent)]" />
        <div className="relative flex h-full flex-col justify-center px-14 py-16">
          <div className="mx-auto w-full max-w-[430px] overflow-hidden rounded-[24px] border border-white/15 bg-surface p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between border-b border-line pb-3 text-xs font-semibold text-ink-2">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-brand" />
                GameHub Studio
              </span>
              <span>14 live games</span>
            </div>
            <ArtImage name="hero-table" className="mx-auto h-auto w-full" />
          </div>
          <p className="mx-auto mt-8 max-w-[430px] text-center font-display text-3xl leading-[1.1] font-extrabold tracking-tight text-white">
            {panelLine}
          </p>
          {panelSub ? (
            <p className="mx-auto mt-2.5 max-w-[380px] text-center text-base text-brand-soft">
              {panelSub}
            </p>
          ) : null}
          <div className="mx-auto mt-7 flex flex-wrap justify-center gap-2 text-xs font-semibold text-white/90">
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1">
              Free forever
            </span>
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1">
              No ads
            </span>
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1">
              Works on 4G
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}
