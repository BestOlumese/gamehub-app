import type { Metadata } from "next";
import { JoinRoomForm } from "@/components/join/join-room-form";
import { ArtImage } from "@/components/site/art-image";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export const metadata: Metadata = {
  title: "Join a room",
  description: "Enter the code your friend sent you: 6 letters for a room, 7 for a tournament.",
};

export default function JoinPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="flex flex-1 items-start justify-center px-4 pt-10 pb-16 sm:pt-16">
        <div className="tile w-full max-w-md overflow-hidden">
          <div className="relative flex items-center justify-between gap-4 border-b border-line bg-paper-2 px-6 py-5 sm:px-8">
            <span
              aria-hidden="true"
              className="absolute inset-0 bg-ankara opacity-65 [mask-image:linear-gradient(100deg,transparent_30%,black_85%)]"
            />
            <div className="relative">
              <p className="eyebrow text-brand-strong">Got a code?</p>
              <h1 className="mt-1 font-display text-2xl leading-[1.12] font-extrabold tracking-tight">
                Join a room
              </h1>
            </div>
            <ArtImage name="game-whot" className="relative h-14 w-auto shrink-0 -rotate-6" />
          </div>
          <div className="p-6 sm:p-8">
            <p className="mb-6 text-sm text-ink-2 sm:text-base">
              Type the 6-letter code your friend sent you. You&apos;ll log in or sign up next if you
              haven&apos;t.
            </p>
            <JoinRoomForm autoFocus />
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
