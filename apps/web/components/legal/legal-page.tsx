import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl px-4 pt-8 pb-16 sm:px-8 sm:pt-12">
        <div className="tile overflow-hidden">
          <div className="relative border-b border-line bg-paper-2 px-6 py-6 sm:px-8">
            <span
              aria-hidden="true"
              className="absolute inset-0 bg-ankara opacity-50 [mask-image:linear-gradient(100deg,transparent_40%,black_90%)]"
            />
            <div className="relative">
              <p className="eyebrow text-brand-strong">GameHub</p>
              <h1 className="mt-1 font-display text-3xl leading-[1.1] font-extrabold tracking-tight sm:text-4xl">
                {title}
              </h1>
              <p className="mt-2 text-sm font-medium text-ink-2">Last updated {updated}</p>
            </div>
          </div>
          <div className="space-y-4 px-6 py-7 text-ink-2 sm:px-8 [&_a]:font-semibold [&_a]:text-brand [&_a]:underline [&_a]:underline-offset-4 [&_h2]:pt-5 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-extrabold [&_h2]:text-ink [&_li]:pl-1 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
            {children}
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
