import { buttonClasses } from "@gamehub/ui/forms/button";
import Link from "next/link";
import { ArtImage } from "@/components/site/art-image";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="tone-snakes w-full max-w-md overflow-hidden rounded-[24px] border border-line bg-surface text-center shadow-md">
        <div className="relative flex justify-center border-b border-line/70 bg-(--g-soft) py-8">
          <span aria-hidden="true" className="pat absolute inset-0" />
          <ArtImage name="game-snakes" className="relative h-24 w-auto" />
        </div>
        <div className="p-6 sm:p-8">
          <p className="eyebrow text-(--g)">404</p>
          <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-ink">
            Page not found
          </h1>
          <p className="mt-2 text-sm text-ink-2 sm:text-base">
            That link slid down a snake. It doesn&apos;t go anywhere.
          </p>
          <Link href="/" className={buttonClasses("primary", "md", "mt-6")}>
            Back to GameHub
          </Link>
        </div>
      </div>
    </main>
  );
}
