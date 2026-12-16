import { buttonClasses } from "@gamehub/ui/forms/button";
import { Trophy } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppHeader } from "@/components/app/app-header";
import { GameGrid } from "@/components/home/game-grid";
import { NoticeBanner } from "@/components/home/notice-banner";
import { FriendsStrip } from "@/components/presence/friends-strip";
import { JoinRoomForm } from "@/components/join/join-room-form";
import { requirePlayer } from "@/server/session";
import { tournamentRecord } from "@/server/tournaments";
import { noticeFor } from "@/server/moderation";

export const metadata: Metadata = { title: "Home", robots: { index: false } };

async function Greeting() {
  const user = await requirePlayer();
  // Results are a bonus line: a database hiccup mustn't take Home down.
  const [record, notice] = await Promise.all([
    tournamentRecord(user.id).catch(() => ({ wins: 0, podiums: 0 })),
    noticeFor(user.id).catch(() => null),
  ]);
  return (
    <>
      <AppHeader user={user} />
      <div className="mx-auto w-full max-w-content px-4 pt-6 sm:px-8 sm:pt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow text-brand">Game lounge</p>
            <h1 className="mt-1 font-display text-3xl leading-[1.08] font-extrabold tracking-tight text-ink sm:text-4xl">
              Hi, <span className="text-brand">@{user.username}</span>
            </h1>
            <p className="mt-1.5 text-sm text-ink-2 sm:text-base">
              Pick a game below, enter a room code, or launch a tournament.
            </p>
          </div>
          {record.podiums ? (
            <p className="inline-flex items-center gap-1.5 rounded-full border border-accent/35 bg-accent-soft px-3.5 py-1.5 text-xs font-bold text-ink sm:text-sm">
              <Trophy size={15} aria-hidden="true" className="text-accent" />
              {record.wins === 1 ? "1 tournament win" : `${record.wins} tournament wins`} ·{" "}
              {record.podiums === 1 ? "1 podium" : `${record.podiums} podiums`}
            </p>
          ) : null}
        </div>
        {notice ? (
          <div className="mt-4">
            <NoticeBanner text={notice} />
          </div>
        ) : null}
      </div>
    </>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-dvh">
      <Suspense fallback={<div className="h-36" aria-busy="true" />}>
        <Greeting />
      </Suspense>

      <main className="mx-auto w-full max-w-content space-y-8 px-4 pt-6 pb-28 sm:px-8 md:pb-16">
        <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
          <section
            aria-labelledby="join-h"
            className="tile flex flex-col justify-between gap-5 p-5 sm:flex-row sm:items-center sm:p-6"
          >
            <div className="min-w-0">
              <p className="eyebrow text-brand">Jump in</p>
              <h2 id="join-h" className="mt-1 font-display text-lg font-extrabold text-ink">
                Got a room code?
              </h2>
              <p className="mt-0.5 text-sm text-ink-2">Type the 6 letters your friend sent you.</p>
            </div>
            <div className="w-full sm:max-w-[300px]">
              <JoinRoomForm />
            </div>
          </section>

          <section
            aria-labelledby="tour-h"
            className="tone-trophy tile tile-lift flex flex-col justify-between gap-5 p-5 sm:flex-row sm:items-center sm:p-6"
          >
            <div className="flex items-start gap-3.5">
              <span className="grid size-11 shrink-0 place-items-center rounded-control bg-(--g-soft) text-(--g) ring-1 ring-(--g)/15">
                <Trophy size={20} aria-hidden="true" />
              </span>
              <div>
                <p className="eyebrow text-(--g)">Multi-stage</p>
                <h2 id="tour-h" className="mt-1 font-display text-lg font-extrabold text-ink">
                  Run a tournament
                </h2>
                <p className="mt-0.5 text-sm text-ink-2">
                  4 to 32 players, any games in stages. Bots can fill in.
                </p>
              </div>
            </div>
            <Link href="/t/new" className={buttonClasses("secondary", "md", "shrink-0")}>
              Set one up
            </Link>
          </section>
        </div>

        <FriendsStrip />

        <section aria-labelledby="games-h">
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h2
              id="games-h"
              className="font-display text-xl font-extrabold tracking-tight text-ink"
            >
              Pick a game
            </h2>
            <p className="text-xs font-semibold text-ink-2">10 live tables</p>
          </div>
          <GameGrid />
        </section>
      </main>
    </div>
  );
}
