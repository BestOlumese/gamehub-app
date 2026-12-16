import { PLACEMENT_GAMES } from "@gamehub/engine/matchmaking";
import { Avatar } from "@gamehub/ui/data-display/avatar";
import { Trophy } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppHeader } from "@/components/app/app-header";
import { EmptyState } from "@/components/app/empty-state";
import { PageBanner } from "@/components/app/page-banner";
import { GAME_NAMES } from "@/lib/game-meta";
import { ago, poolName } from "@/lib/ratings/pools";
import { profileOf, type RecentMatch } from "@/server/profile";
import { requirePlayer } from "@/server/session";
import { FriendButton } from "@/components/presence/friend-button";
import { relationOf } from "@/server/friends";

export const metadata: Metadata = { title: "Profile", robots: { index: false } };

const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
};

/** "Won", "Lost", "Draw" for two; "2nd" (or "=2nd") for more. */
function result(m: RecentMatch): string {
  if (m.players === 2) return m.shared ? "Draw" : m.place === 1 ? "Won" : "Lost";
  return `${m.shared ? "=" : ""}${ordinal(m.place)}`;
}

function where(m: RecentMatch): string {
  const name = GAME_NAMES[m.game as keyof typeof GAME_NAMES] ?? m.game;
  const clock = m.timeControl ? ` ${m.timeControl}` : "";
  const size = m.players > 2 ? ` · ${m.players} players` : "";
  const kind = m.kind === "quick" ? "" : m.kind === "tournament" ? " · tournament" : " · room";
  return `${name}${clock}${size}${kind}`;
}

async function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const me = await requirePlayer();
  const p = await profileOf((await params).username);
  if (!p) notFound();
  const mine = p.id === me.id;
  const relation = mine ? null : await relationOf(me.id, p.id);
  return (
    <>
      <AppHeader user={me} />
      <main className="mx-auto w-full max-w-2xl space-y-6 px-4 pt-6 pb-28 sm:px-8 sm:pt-8 md:pb-16">
        <PageBanner
          lead={
            <span className="block rounded-full ring-2 ring-line ring-offset-2 ring-offset-surface">
              <Avatar username={p.username} image={p.image} size={64} />
            </span>
          }
          title={<span className="text-2xl break-all">@{p.username}</span>}
          sub={`Playing since ${p.since.toLocaleDateString("en-NG", { month: "long", year: "numeric" })}`}
        >
          {p.podiums ? (
            <p className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-accent/35 bg-accent-soft px-3 py-0.5 text-xs font-bold text-ink sm:text-sm">
              <Trophy size={14} aria-hidden="true" className="text-accent" />
              {p.wins === 1 ? "1 tournament win" : `${p.wins} tournament wins`} ·{" "}
              {p.podiums === 1 ? "1 podium" : `${p.podiums} podiums`}
            </p>
          ) : null}
          {p.solo ? (
            <p className="mt-1.5 text-sm text-ink-2">
              Football solo run: best {p.solo.best}/4 ·{" "}
              {p.solo.runs === 1 ? "1 run" : `${p.solo.runs} runs`}
            </p>
          ) : null}
        </PageBanner>
        {relation && relation !== "self" ? (
          <FriendButton userId={p.id} relation={relation} />
        ) : null}

        <section aria-labelledby="games-h">
          <h2
            id="games-h"
            className="mb-3 font-display text-lg font-extrabold tracking-tight text-ink"
          >
            Games
          </h2>
          {p.cards.length ? (
            <ul className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {p.cards.map((c) => {
                const winPct = Math.round((c.won / Math.max(1, c.played)) * 100);
                return (
                  <li
                    key={`${c.game}-${c.variant}`}
                    className={`tone-${c.game} tile relative overflow-hidden p-5`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="size-2.5 shrink-0 rounded-full bg-(--g)"
                        aria-hidden="true"
                      />
                      <p className="truncate text-sm font-bold text-ink">
                        {poolName(c.game, c.variant)}
                      </p>
                    </div>
                    <div className="mt-3">
                      {c.rating !== null ? (
                        <p className="font-display text-3xl leading-none font-extrabold text-ink tabular-nums">
                          {c.rating}
                        </p>
                      ) : c.ranked ? (
                        <div className="space-y-1.5">
                          <p className="text-sm font-bold text-ink">
                            Placement {c.ranked}/{PLACEMENT_GAMES}
                          </p>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                            <div
                              className="h-full rounded-full bg-(--g)"
                              style={{
                                width: `${Math.min(100, Math.round((c.ranked / PLACEMENT_GAMES) * 100))}%`,
                              }}
                            />
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm font-semibold text-ink-2">Not ranked yet</p>
                      )}
                      <p className="mt-2.5 text-xs font-medium text-ink-2 tabular-nums sm:text-sm">
                        {c.played} played · {winPct}% won
                        {c.currentStreak > 1 ? ` · ${c.currentStreak} in a row` : ""}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState art="game-chess" title={mine ? "No games yet" : "Nothing played yet"}>
              {mine ? "Play a quick match or a room with friends, and your stats land here." : null}
            </EmptyState>
          )}
        </section>

        {p.recent.length ? (
          <section aria-labelledby="recent-h">
            <h2
              id="recent-h"
              className="mb-3 font-display text-lg font-extrabold tracking-tight text-ink"
            >
              Recent
            </h2>
            <ul className="divide-y divide-line overflow-hidden tile">
              {p.recent.map((m) => {
                const delta =
                  m.ratingBefore !== null && m.ratingAfter !== null
                    ? m.ratingAfter - m.ratingBefore
                    : null;
                const outcome = result(m);
                const pill =
                  outcome === "Won" || outcome === "1st"
                    ? "bg-brand-soft text-brand-strong"
                    : outcome === "Lost"
                      ? "bg-danger-soft text-danger-strong"
                      : "bg-surface-2 text-ink-2";
                return (
                  <li
                    key={m.id}
                    className={`tone-${m.game} flex items-center gap-3 px-4 py-3.5 text-sm transition-colors hover:bg-paper/60 sm:px-5`}
                  >
                    <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-(--g)" />
                    <span className="min-w-0 flex-1 truncate font-medium text-ink">{where(m)}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${pill}`}>
                      {outcome}
                    </span>
                    {delta !== null ? (
                      <span
                        className={`w-10 text-right font-bold tabular-nums ${delta >= 0 ? "text-brand-strong" : "text-danger-strong"}`}
                      >
                        {delta >= 0 ? `+${delta}` : delta}
                      </span>
                    ) : null}
                    <span className="w-20 text-right text-xs text-ink-3">{ago(m.endedAt)}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}
      </main>
    </>
  );
}

export default function Page({ params }: { params: Promise<{ username: string }> }) {
  return (
    <div className="min-h-dvh">
      <Suspense fallback={<div className="h-40" aria-busy="true" />}>
        <ProfilePage params={params} />
      </Suspense>
    </div>
  );
}
