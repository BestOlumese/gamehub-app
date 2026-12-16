import { buttonClasses } from "@gamehub/ui/forms/button";
import Link from "next/link";
import { ArtImage } from "@/components/site/art-image";

export function Hero() {
  return (
    <section className="mx-auto grid max-w-content items-center gap-10 px-4 pt-8 pb-14 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pt-14 lg:pb-20">
      <div>
        <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1 text-xs font-extrabold tracking-wide text-ink-2 uppercase shadow-[0_2px_0_var(--color-line-edge)]">
          <span className="size-2 rounded-full bg-brand" aria-hidden="true" />
          Free · 9 games · Any phone
        </p>
        <h1 className="mt-5 font-display text-4xl leading-[1.04] font-extrabold tracking-tight sm:text-[58px]">
          Your games.
          <br />
          Your people.
          <br />
          <span className="text-brand">No wahala.</span>
        </h1>
        <p className="mt-5 max-w-md text-lg text-ink-2">
          Whot, Ludo, Chess, Draft, Naija Plots and Football Draft — live in your browser. Open a
          room, drop the link in your WhatsApp group, and play.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/signup" className={buttonClasses("primary", "lg", "sm:px-7")}>
            Play free
          </Link>
          <Link href="/join" className={buttonClasses("secondary", "lg", "sm:px-7")}>
            I have a room code
          </Link>
        </div>
        <dl className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-5 text-sm font-semibold text-ink-2">
          <div>
            <dt className="sr-only">Cost</dt>
            <dd>Free forever, no ads</dd>
          </div>
          <div>
            <dt className="sr-only">Devices</dt>
            <dd>Nothing to install</dd>
          </div>
          <div>
            <dt className="sr-only">Resilience</dt>
            <dd>60 s disconnect hold</dd>
          </div>
        </dl>
      </div>

      <div className="tile relative overflow-hidden bg-paper-2 p-5 sm:p-8">
        <div
          className="absolute inset-0 bg-ankara opacity-75 [mask-image:radial-gradient(closest-side,black_58%,transparent)]"
          aria-hidden="true"
        />
        <div className="relative flex items-center justify-between gap-2 pb-2">
          <span className="eyebrow text-brand-strong">Live table</span>
          <span className="rounded-full border border-line bg-surface px-2.5 py-0.5 text-xs font-bold text-ink">
            2–32 players
          </span>
        </div>
        <ArtImage name="hero-table" className="relative mx-auto h-auto w-full max-w-[480px]" />
        <span aria-hidden="true" className="strip absolute inset-x-0 bottom-0" />
      </div>
    </section>
  );
}
