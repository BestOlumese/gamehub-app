import { buttonClasses } from "@gamehub/ui/forms/button";
import Link from "next/link";

export function FinalCta() {
  return (
    <section className="mx-auto max-w-content px-4 py-16 sm:px-8 sm:py-24">
      <div className="relative overflow-hidden rounded-[28px] bg-brand px-6 py-14 text-center text-white shadow-lg sm:px-14 sm:py-18">
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-ankara-brand opacity-35 [mask-image:radial-gradient(closest-side,transparent_30%,black_90%)]"
        />
        <div className="relative mx-auto max-w-lg">
          <h2 className="font-display text-3xl leading-[1.06] font-extrabold tracking-tight sm:text-4xl">
            Your table is waiting.
          </h2>
          <p className="mt-3 text-base text-brand-soft sm:text-lg">
            Sign up in a minute with Google or your email. Free forever.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/signup"
              className={buttonClasses(
                "secondary",
                "lg",
                "border-transparent bg-surface text-ink hover:bg-brand-soft sm:px-8",
              )}
            >
              Play free
            </Link>
            <Link
              href="/join"
              className={buttonClasses(
                "ghost",
                "lg",
                "border border-white/25 text-white hover:bg-white/12 hover:text-white sm:px-6",
              )}
            >
              Join with a code
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
