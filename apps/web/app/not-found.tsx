import { buttonClasses } from "@gamehub/ui/forms/button";
import Link from "next/link";
import { ArtImage } from "@/components/site/art-image";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="tile tone-snakes w-full max-w-md overflow-hidden text-center">
        <div className="relative flex justify-center border-b-4 border-(--g) bg-(--g-soft) py-7">
          <span aria-hidden="true" className="pat absolute inset-0" />
          <ArtImage name="game-snakes" className="relative h-24 w-auto -rotate-3" />
        </div>
        <div className="p-6 sm:p-8">
          <h1 className="font-display text-2xl font-extrabold tracking-tight">Page not found</h1>
          <p className="mt-2 text-ink-2">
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
