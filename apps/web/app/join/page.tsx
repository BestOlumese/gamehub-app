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
      <main className="flex flex-1 items-start justify-center px-4 pt-12 pb-16 sm:pt-20">
        <div className="w-full max-w-md overflow-hidden rounded-[24px] border border-line bg-surface shadow-md">
          <div className="flex items-center justify-between gap-4 border-b border-line bg-paper/70 px-6 py-5 sm:px-8">
            <div>
              <p className="eyebrow text-brand">Room invite</p>
              <h1 className="mt-1 font-display text-2xl leading-[1.12] font-extrabold tracking-tight text-ink">
                Join a room
              </h1>
            </div>
            <span className="flex size-14 shrink-0 items-center justify-center rounded-control border border-line bg-surface p-1.5 shadow-sm">
              <ArtImage name="game-whot" className="h-10 w-auto" />
            </span>
          </div>
          <div className="p-6 sm:p-8">
            <p className="mb-6 text-sm leading-relaxed text-ink-2">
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
