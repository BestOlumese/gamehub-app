import { buttonClasses } from "@gamehub/ui/forms/button";
import Link from "next/link";

export function FinalCta() {
  return (
    <section className="mx-auto max-w-content px-4 py-16 sm:px-8 sm:py-20">
      <div className="relative overflow-hidden rounded-card border border-brand-strong bg-brand px-6 py-12 text-center text-white shadow-[0_4px_0_var(--color-brand-strong)] sm:px-12 sm:py-16">
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-ankara-brand opacity-55 [mask-image:radial-gradient(closest-side,transparent_35%,black_90%)]"
        />
        <div className="relative mx-auto max-w-lg">
          <h2 className="font-display text-3xl leading-[1.08] font-extrabold tracking-tight sm:text-4xl">
            Your table is waiting.
          </h2>
          <p className="mt-3 text-lg text-brand-soft">
            Sign up in a minute with Google or your email. Free forever.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/signup"
              className={buttonClasses(
                "secondary",
                "lg",
                "border-white bg-surface text-ink sm:px-8",
              )}
            >
              Play free
            </Link>
            <Link
              href="/join"
              className={buttonClasses(
                "ghost",
                "lg",
                "border border-white/30 text-white hover:bg-white/10 sm:px-6",
              )}
            >
              Join with a code
            </Link>
          </div>
        </div>
        <span aria-hidden="true" className="strip absolute inset-x-0 bottom-0" />
      </div>
    </section>
  );
}
