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
      <main className="mx-auto w-full max-w-2xl px-4 pt-10 pb-20 sm:px-8 sm:pt-14">
        <div className="overflow-hidden rounded-[24px] border border-line bg-surface shadow-sm">
          <div className="border-b border-line bg-paper/70 px-6 py-7 sm:px-8">
            <p className="eyebrow text-brand">Legal</p>
            <h1 className="mt-1.5 font-display text-3xl leading-[1.1] font-extrabold tracking-tight text-ink sm:text-4xl">
              {title}
            </h1>
            <p className="mt-2 text-sm text-ink-2">Last updated {updated}</p>
          </div>
          <div className="space-y-4 px-6 py-8 text-ink-2 sm:px-8 [&_a]:font-semibold [&_a]:text-brand [&_a]:underline [&_a]:underline-offset-4 [&_h2]:pt-5 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-extrabold [&_h2]:text-ink [&_li]:pl-1 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
            {children}
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
