import { buttonClasses } from "@gamehub/ui/forms/button";
import Link from "next/link";
import { ArtImage } from "@/components/site/art-image";

const GONE = {
  title: "This room has closed",
  body: "The game finished or everyone left a while ago. Start a new one from home.",
};

const copy: Record<number, { title: string; body: string }> = {
  4001: {
    title: "Opened in another tab",
    body: "This game is open somewhere else. Carry on there, or reload this page to play here instead.",
  },
  4004: {
    title: "This room has closed",
    body: "The game finished or everyone left a while ago. Start a new one from home.",
  },
  4008: { title: "You were removed", body: "The host removed you from this room." },
  4009: {
    title: "Too many watching",
    body: "20 people are already watching this game. Try again in a bit.",
  },
  1000: { title: "You left the game", body: "See you at the next table." },
};

export function RoomClosed({ code }: { code: number }) {
  const c = copy[code] ?? GONE;
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-16 text-center">
      <div className="tile w-full p-7 sm:p-8">
        <div className="mx-auto mb-5 flex size-24 items-center justify-center rounded-full bg-paper">
          <ArtImage name="hero-table" className="h-16 w-auto" />
        </div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">{c.title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-2 sm:text-base">{c.body}</p>
        <Link href="/home" className={buttonClasses("primary", "lg", "mt-6 w-full")}>
          Back home
        </Link>
      </div>
    </div>
  );
}
