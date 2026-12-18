"use client";

import {
  getMoleMap,
  ROLE_INFO,
  type MoleMapDef,
  type MoleTimelineEvent,
  type MoleView,
} from "@gamehub/engine/mole";
import { Button, buttonClasses } from "@gamehub/ui/forms/button";
import { Award, FileText, ShieldCheck, Skull, Wrench } from "lucide-react";
import Link from "next/link";
import type { Snapshot } from "@/lib/room/store";
import { RematchLabel } from "../rematch-label";
import { ResultShell } from "../result-shell";
import { seatName } from "../rps/names";
import { MoleAvatarArt } from "./avatar-art";

type Props = {
  snap: Snapshot;
  view: MoleView;
  avatars: number[];
  onRematch: () => void;
};

function winSubtitle(view: MoleView): string {
  switch (view.winReason) {
    case "tasks_done":
      return "Residents finished every compound task.";
    case "moles_ejected":
      return "Every Mole was caught and voted out.";
    case "mole_parity":
      return "The Mole outnumbered the compound.";
    case "crisis_meltdown":
      return "Compound crisis wasn't fixed in time.";
    case "cruise_ejected":
      return "Cruise convinced everyone to eject them!";
    case "time_limit":
      return "Time limit reached — decided by task progress.";
    default:
      return "Match complete.";
  }
}

function describeTimelineEvent(
  ev: MoleTimelineEvent,
  nameOf: (seat: number) => string,
  map: MoleMapDef,
): string {
  const actor = ev.actor !== undefined ? nameOf(ev.actor) : "Someone";
  const target = ev.target !== undefined ? nameOf(ev.target) : "someone";
  const room = ev.room ? (map.rooms.find((r) => r.id === ev.room)?.short ?? ev.room) : "";

  switch (ev.kind) {
    case "kill":
      return `${actor} knocked out ${target}${room ? ` in ${room}` : ""}.`;
    case "shield_block":
      return `${actor}'s Guard shield saved ${target}${room ? ` in ${room}` : ""}!`;
    case "vent":
      return `${actor} used a secret shortcut into ${room}.`;
    case "sabotage":
      return `${actor} triggered ${ev.detail === "blackout" ? map.blackoutName : ev.detail === "crisis" ? map.crisisName : `Door Lock (${room})`}.`;
    case "sabotage_fixed":
      return `${actor} fixed the ${ev.detail === "blackout" ? "power blackout" : "crisis"} in ${room}.`;
    case "visual_task":
      return `${actor} cleared a visual task in ${room}.`;
    case "report":
      return `${actor} reported ${target}'s body in ${room}.`;
    case "emergency":
      return `${actor} rang the emergency bell.`;
    case "eject":
      return `${target} was voted out (${ev.detail ? (ROLE_INFO[ev.detail as keyof typeof ROLE_INFO]?.name ?? ev.detail) : "ejected"}).`;
    case "skip_eject":
      return `Meeting ended with no ejection (${ev.detail ?? "skipped"}).`;
    case "watchman_hit":
      return `Watchman ${actor} confronted and caught Mole ${target} in ${room}!`;
    case "watchman_miss":
      return `Watchman ${actor} confronted innocent ${target} in ${room} and fell.`;
    case "win":
      return "Match closed.";
  }
}

/** End-of-match Mole podium, illustrated compound artwork, full role reveal, awards, and Case File. */
export function ResultSheet({ snap, view, avatars, onRematch }: Props) {
  const map = getMoleMap(view.mapId);
  const nameOf = (s: number) => seatName(snap.seats, s);
  const iWon = snap.you !== "spectator" && view.winners.includes(snap.you);
  const headline =
    view.winTeam === "residents"
      ? iWon
        ? "Residents win!"
        : "Residents cleared the compound"
      : view.winTeam === "cruise"
        ? "Cruise wins solo!"
        : iWon
          ? "You took over the compound!"
          : "The Mole wins!";

  const ordered = [...view.players].sort((a, b) => {
    const aw = view.winners.includes(a.seat) ? 1 : 0;
    const bw = view.winners.includes(b.seat) ? 1 : 0;
    return bw - aw || Number(b.alive) - Number(a.alive) || a.seat - b.seat;
  });

  const topKiller = [...view.players].sort((a, b) => b.kills - a.kills)[0];
  const topTasker = [...view.players].sort((a, b) => b.tasksCompleted - a.tasksCompleted)[0];
  const topFixer = [...view.players].sort((a, b) => b.sabotagesFixed - a.sabotagesFixed)[0];
  const topVoter = [...view.players].sort((a, b) => b.correctVotes - a.correctVotes)[0];

  const replayRows = view.caseFile.filter((e) => e.kind !== "win").slice(0, 24);

  return (
    <ResultShell
      game="mole"
      labelId="mole-result-h"
      title={headline}
      sub={`${map.name} · ${winSubtitle(view)}`}
      winner={view.winners[0] ?? null}
      seats={snap.seats}
    >
      <div className="mt-4 space-y-5">
        {/* Illustrated Compound Diorama Vignette */}
        <div className="overflow-hidden rounded-card border border-line bg-paper">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/art/mole/compound-banner.webp"
            width={720}
            height={405}
            alt="Lagos Compound case file illustration"
            className="h-32 w-full object-cover"
            loading="lazy"
            decoding="async"
          />
        </div>

        {/* Revealed Roster */}
        <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-paper text-sm">
          {ordered.map((p) => {
            const roleInfo = p.role ? ROLE_INFO[p.role] : ROLE_INFO.resident;
            const won = view.winners.includes(p.seat);
            const mine = p.seat === snap.you;
            return (
              <li
                key={p.seat}
                className={`flex items-center justify-between gap-2.5 px-3 py-2.5 ${mine ? "bg-(--g-soft)/70" : ""}`}
              >
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <MoleAvatarArt
                    avatarIndex={avatars[p.seat] ?? p.seat}
                    size={32}
                    ghost={!p.alive}
                    className="shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-sm font-bold text-ink">
                      <span className="truncate">{nameOf(p.seat)}</span>
                      {mine ? <span className="shrink-0 text-xs text-(--g)">(You)</span> : null}
                    </p>
                    <p className="text-[11px] text-ink-2">
                      {won ? <span className="font-bold text-brand-strong">Winner · </span> : null}
                      {p.kills > 0 ? `${p.kills} KO` : `${p.tasksCompleted} tasks`}
                      {p.sabotagesFixed > 0 ? ` · ${p.sabotagesFixed} fixed` : ""}
                      {p.correctVotes > 0 ? ` · ${p.correctVotes} Mole vote` : ""}
                      {!p.alive ? (p.ejected ? " · Ejected" : " · Knocked out") : ""}
                    </p>
                  </div>
                </div>
                <span
                  className="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold text-white"
                  style={{ backgroundColor: roleInfo.color }}
                >
                  {roleInfo.name}
                </span>
              </li>
            );
          })}
        </ul>

        {/* Match Awards */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          {topKiller && topKiller.kills > 0 ? (
            <div className="rounded-control border border-line bg-surface px-3 py-2">
              <p className="flex items-center gap-1 font-bold text-(--g)">
                <Skull size={12} aria-hidden="true" /> Mastermind
              </p>
              <p className="truncate font-semibold text-ink">
                {nameOf(topKiller.seat)} ({topKiller.kills} KO)
              </p>
            </div>
          ) : null}
          {topTasker && topTasker.tasksCompleted > 0 ? (
            <div className="rounded-control border border-line bg-surface px-3 py-2">
              <p className="flex items-center gap-1 font-bold text-brand-strong">
                <Award size={12} aria-hidden="true" /> Task Machine
              </p>
              <p className="truncate font-semibold text-ink">
                {nameOf(topTasker.seat)} ({topTasker.tasksCompleted} done)
              </p>
            </div>
          ) : null}
          {topFixer && topFixer.sabotagesFixed > 0 ? (
            <div className="rounded-control border border-line bg-surface px-3 py-2">
              <p className="flex items-center gap-1 font-bold text-ink">
                <Wrench size={12} aria-hidden="true" /> Clutch Fixer
              </p>
              <p className="truncate font-semibold text-ink">
                {nameOf(topFixer.seat)} ({topFixer.sabotagesFixed} fixed)
              </p>
            </div>
          ) : null}
          {topVoter && topVoter.correctVotes > 0 ? (
            <div className="rounded-control border border-line bg-surface px-3 py-2">
              <p className="flex items-center gap-1 font-bold text-brand-strong">
                <ShieldCheck size={12} aria-hidden="true" /> Sharp Eye
              </p>
              <p className="truncate font-semibold text-ink">
                {nameOf(topVoter.seat)} ({topVoter.correctVotes} caught)
              </p>
            </div>
          ) : null}
        </div>

        {/* Chronological Case File Replay */}
        <div className="space-y-2 border-t border-line pt-4">
          <h3 className="flex items-center gap-1.5 font-display text-sm font-extrabold text-ink">
            <FileText size={15} className="text-(--g)" aria-hidden="true" />
            Case File Replay
          </h3>
          {replayRows.length === 0 ? (
            <p className="text-xs text-ink-2">Quiet round — no incidents recorded.</p>
          ) : (
            <ol className="max-h-52 space-y-1.5 overflow-y-auto rounded-card border border-line bg-paper p-2.5 text-xs">
              {replayRows.map((ev) => (
                <li
                  key={ev.seq}
                  className="flex items-start gap-2 rounded-control bg-surface px-2.5 py-1.5"
                >
                  <span className="mt-0.5 shrink-0 rounded bg-(--g-soft) px-1.5 py-0.5 font-mono text-[10px] font-bold text-(--g)">
                    R{ev.round}
                  </span>
                  <span className="leading-snug text-ink">
                    {describeTimelineEvent(ev, nameOf, map)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="flex gap-3 pt-1">
          <Link href="/home" className={buttonClasses("secondary", "lg", "flex-1")}>
            Home
          </Link>
          {snap.you !== "spectator" ? (
            <Button className="flex-1" size="lg" onClick={onRematch}>
              <RematchLabel />
            </Button>
          ) : null}
        </div>
      </div>
    </ResultShell>
  );
}
