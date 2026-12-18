"use client";

import {
  formatMoleClue,
  getMoleMap,
  MOLE_CLUE_PRESETS,
  ROLE_INFO,
  type MoleClueKind,
  type MoleView,
} from "@gamehub/engine/mole";
import type { SeatPublic } from "@gamehub/protocol";
import { Button } from "@gamehub/ui/forms/button";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Check,
  Clock,
  MessageSquare,
  Send,
  ShieldAlert,
  SkipForward,
} from "lucide-react";
import { useState } from "react";
import { seatName } from "../rps/names";
import { MoleAvatarArt } from "./avatar-art";

type Props = {
  view: MoleView;
  seats: SeatPublic[];
  avatars: number[];
  you: number | "spectator";
  secondsLeft: number;
  onClue: (kind: MoleClueKind, target?: number, room?: string) => void;
  onVote: (target: number | "skip") => void;
  onReady: () => void;
};

/**
 * Illustrated, effortless Meeting & Voting Desk for The Mole:
 * - Emergency Bell editorial banner art + 3-step stepper (Clues → Vote → Verdict)
 * - Early "Ready to Vote" skip button during Discussion
 * - Two-Step Confirm Voting + illustrated Role Portrait reveal on ejection
 * - 2-Tap Quick-Clue Builder + scrollable Witness & Bot Clue feed
 */
export function MeetingDesk({
  view,
  seats,
  avatars,
  you,
  secondsLeft,
  onClue,
  onVote,
  onReady,
}: Props) {
  const meeting = view.meeting;
  const map = getMoleMap(view.mapId);
  const [pendingVote, setPendingVote] = useState<number | "skip" | null>(null);
  const [clueKind, setClueKind] = useState<MoleClueKind | null>(null);
  const [clueTarget, setClueTarget] = useState<number | null>(null);
  const [clueRoom, setClueRoom] = useState<string | null>(null);

  if (!meeting) return null;

  const isSpectator = you === "spectator";
  const myAlive = !isSpectator && view.myAlive;
  const isDiscuss = view.phase === "meeting_discuss";
  const isVote = view.phase === "meeting_vote";
  const isReveal = view.phase === "eject_reveal";
  const canVote = isVote && myAlive && meeting.myVote === null;
  const myCluesUsed = isSpectator ? 3 : meeting.clues.filter((c) => c.by === you).length;
  const canPostClue = (isDiscuss || isVote) && myAlive && myCluesUsed < 3;

  const nameOf = (s: number) => seatName(seats, s);
  const callerName = nameOf(meeting.caller);
  const bodyName = meeting.bodySeat !== null ? nameOf(meeting.bodySeat) : null;
  const bodyRoomName = meeting.bodyRoom
    ? (map.rooms.find((r) => r.id === meeting.bodyRoom)?.name ?? meeting.bodyRoom)
    : null;

  const activePreset = clueKind
    ? (MOLE_CLUE_PRESETS.find((p) => p.kind === clueKind) ?? null)
    : null;

  const timerText = isDiscuss
    ? secondsLeft > 0
      ? `Discuss · ${secondsLeft}s`
      : "Opening vote…"
    : isVote
      ? secondsLeft > 0
        ? `Vote · ${secondsLeft}s`
        : "Tallying votes…"
      : secondsLeft > 0
        ? `Next round · ${secondsLeft}s`
        : "Reopening compound…";

  function submitClue() {
    if (!activePreset) return;
    if (activePreset.needsTarget && clueTarget === null) return;
    if (activePreset.needsRoom && !clueRoom) return;
    onClue(
      activePreset.kind,
      activePreset.needsTarget && clueTarget !== null ? clueTarget : undefined,
      activePreset.needsRoom && clueRoom ? clueRoom : undefined,
    );
    setClueKind(null);
    setClueTarget(null);
    setClueRoom(null);
  }

  function votersFor(key: string): number[] {
    if (!meeting?.votes) return [];
    const out: number[] = [];
    for (const [voterStr, voted] of Object.entries(meeting.votes)) {
      if (String(voted) === key) out.push(Number(voterStr));
    }
    return out;
  }

  const stepIndex = isDiscuss ? 0 : isVote ? 1 : 2;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-3 py-4 sm:px-5">
      {/* Illustrated Meeting Header Card */}
      <section className="tile overflow-hidden border-(--g)/35">
        <div className="grid grid-cols-1 bg-(--g) text-white sm:grid-cols-[minmax(0,1fr)_220px]">
          <div className="flex flex-col justify-between gap-3 p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-full bg-white/15">
                {meeting.kind === "report" ? (
                  <AlertTriangle size={20} aria-hidden="true" />
                ) : (
                  <Bell size={20} aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold tracking-wider text-white/80 uppercase">
                  Round {meeting.round} ·{" "}
                  {meeting.kind === "report" ? "Body reported" : "Emergency bell"}
                </p>
                <h2 className="font-display text-lg leading-snug font-extrabold sm:text-xl">
                  {meeting.kind === "report"
                    ? `${callerName} found ${bodyName ?? "a body"} in ${bodyRoomName ?? "the compound"}`
                    : `${callerName} rang the compound emergency bell`}
                </h2>
              </div>
            </div>

            {/* Live phase timer + instant Ready to Vote skip */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/18 px-3.5 py-1.5 text-xs font-extrabold tabular-nums">
                <Clock size={14} aria-hidden="true" />
                {timerText}
              </span>

              {isDiscuss && myAlive ? (
                <button
                  type="button"
                  disabled={view.myReady}
                  onClick={onReady}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-extrabold text-(--g) shadow-xs transition-all hover:bg-(--g-soft) active:scale-95 disabled:opacity-75"
                >
                  {view.myReady ? (
                    <>
                      <Check size={14} aria-hidden="true" />
                      Ready ({view.readyCount}/{view.readyTotal})
                    </>
                  ) : (
                    <>
                      Ready to Vote <ArrowRight size={13} aria-hidden="true" />
                    </>
                  )}
                </button>
              ) : null}
            </div>
          </div>

          {/* Illustrated Emergency Bell studio artwork */}
          <div className="relative hidden overflow-hidden sm:block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/art/mole/meeting-bell.webp"
              width={640}
              height={360}
              alt=""
              className="h-full w-full object-cover"
              decoding="async"
            />
            <div
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-(--g) to-transparent"
            />
          </div>
        </div>

        {/* Crisp 3-step meeting progress stepper */}
        <div className="grid grid-cols-3 border-t border-line bg-surface text-center text-xs font-bold">
          {["1. Share Clues", "2. Cast Vote", "3. Verdict"].map((label, idx) => (
            <div
              key={label}
              className={`px-2 py-2 ${
                idx === stepIndex
                  ? "border-b-2 border-(--g) bg-(--g-soft)/55 font-extrabold text-(--g)"
                  : idx < stepIndex
                    ? "text-brand-strong"
                    : "text-ink-3"
              }`}
            >
              {label}
            </div>
          ))}
        </div>

        {/* Dramatic Illustrated Ejection Reveal Banner */}
        {isReveal ? (
          <div className="border-t border-line bg-(--g-soft)/65 px-4 py-4 sm:px-6">
            {meeting.ejected !== null ? (
              <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:justify-center sm:text-left">
                {meeting.ejectedRole ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/art/mole/role-${meeting.ejectedRole}.webp`}
                    width={84}
                    height={84}
                    alt={ROLE_INFO[meeting.ejectedRole].name}
                    className="size-20 shrink-0 rounded-card border-2 border-white object-cover shadow-md"
                    decoding="async"
                  />
                ) : (
                  <MoleAvatarArt
                    avatarIndex={avatars[meeting.ejected] ?? meeting.ejected}
                    size={56}
                  />
                )}
                <div className="space-y-1">
                  <p className="font-display text-xl font-extrabold text-ink">
                    {nameOf(meeting.ejected)} was ejected!
                  </p>
                  {meeting.ejectedRole ? (
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold text-white"
                      style={{ backgroundColor: ROLE_INFO[meeting.ejectedRole].color }}
                    >
                      {meeting.ejectedRole === "mole"
                        ? "They were The Mole!"
                        : meeting.ejectedRole === "cruise"
                          ? "They were Cruise — Wildcard Solo Win!"
                          : `They were ${ROLE_INFO[meeting.ejectedRole].name}.`}
                    </span>
                  ) : (
                    <p className="text-xs font-semibold text-ink-2">
                      Confirm ejects is off — their role stays secret until Case File.
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-1 text-center">
                <p className="font-display text-lg font-extrabold text-ink">
                  {meeting.ejectReason === "tie"
                    ? "Tie vote — no one was ejected."
                    : "Vote skipped — no one was ejected."}
                </p>
                <p className="text-xs font-semibold text-ink-2">
                  The compound reopens in a moment. Stay sharp.
                </p>
              </div>
            )}
          </div>
        ) : null}
      </section>

      {/* Main two-column meeting layout */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Left: Suspect cards & two-step confirm voting */}
        <section className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-extrabold text-ink">
                {isDiscuss
                  ? "Read the witness clues & share yours"
                  : isVote
                    ? meeting.myVote !== null
                      ? "Your vote is locked — waiting on remaining votes"
                      : myAlive
                        ? "Who is The Mole? Tap a suspect to vote"
                        : "Watching the vote live"
                    : "Final vote tally"}
              </h3>
              <p className="text-xs text-ink-2">
                {isDiscuss
                  ? "Tap Ready to Vote once everyone's clue is in."
                  : `${view.players.filter((p) => p.alive && p.hasVoted).length} of ${view.players.filter((p) => p.alive).length} alive players voted`}
              </p>
            </div>
            {!myAlive && !isSpectator ? (
              <span className="rounded-full border border-line bg-surface-2 px-3 py-1 text-xs font-bold text-ink-2">
                Knocked out · Ghost mode
              </span>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {view.players.map((p) => {
              const isMe = p.seat === you;
              const isFellow = view.fellowMoles.includes(p.seat);
              const isPending = pendingVote === p.seat;
              const isMyLocked = meeting.myVote === p.seat;
              const count = meeting.tally?.[String(p.seat)] ?? 0;
              const voters = votersFor(String(p.seat));
              const selectable = canVote && p.alive;

              return (
                <div
                  key={p.seat}
                  className={`tile relative flex flex-col gap-2 p-3 transition-all ${
                    !p.alive
                      ? "bg-surface-2/70 opacity-70"
                      : isPending
                        ? "border-(--g) bg-(--g-soft)/65 ring-2 ring-(--g)/25"
                        : isMyLocked
                          ? "border-brand bg-brand-soft/60"
                          : selectable
                            ? "hover:border-(--g)/60"
                            : ""
                  }`}
                >
                  <button
                    type="button"
                    disabled={!selectable}
                    onClick={() => setPendingVote(isPending ? null : p.seat)}
                    className="flex w-full items-center gap-3 text-left disabled:cursor-default"
                  >
                    <MoleAvatarArt
                      avatarIndex={avatars[p.seat] ?? p.seat}
                      size={42}
                      ghost={!p.alive}
                      className="shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 truncate text-sm font-extrabold text-ink">
                        <span className="truncate">{nameOf(p.seat)}</span>
                        {isMe ? (
                          <span className="shrink-0 text-xs font-bold text-brand-strong">
                            (You)
                          </span>
                        ) : null}
                        {isFellow ? (
                          <span className="shrink-0 rounded-full bg-(--g) px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                            Mole
                          </span>
                        ) : null}
                      </p>
                      <p className="text-xs font-semibold text-ink-2">
                        {!p.alive
                          ? p.ejected
                            ? p.role
                              ? `Ejected · ${ROLE_INFO[p.role].name}`
                              : "Ejected"
                            : "Knocked out"
                          : p.seat === meeting.caller
                            ? "Called meeting"
                            : p.hasVoted && isVote
                              ? "Voted ✓"
                              : selectable
                                ? "Tap to vote"
                                : "Alive"}
                      </p>
                    </div>

                    {p.alive && p.hasVoted && isVote ? (
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-strong">
                        <Check size={14} aria-hidden="true" />
                      </span>
                    ) : null}
                    {isReveal && count > 0 ? (
                      <span className="shrink-0 rounded-full bg-(--g) px-2.5 py-0.5 font-display text-xs font-extrabold text-white tabular-nums">
                        {count} {count === 1 ? "vote" : "votes"}
                      </span>
                    ) : null}
                  </button>

                  {/* Two-step confirm action bar */}
                  {isPending && selectable ? (
                    <div className="flex items-center gap-2 border-t border-line pt-2">
                      <Button
                        size="md"
                        variant="danger"
                        className="min-h-9 flex-1 py-1.5 text-xs"
                        onClick={() => {
                          onVote(p.seat);
                          setPendingVote(null);
                        }}
                      >
                        Confirm eject {nameOf(p.seat)}
                      </Button>
                      <Button
                        size="md"
                        variant="ghost"
                        className="min-h-9 px-3 py-1.5 text-xs"
                        onClick={() => setPendingVote(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : null}

                  {/* Voter chips on reveal when votes are visible */}
                  {isReveal && voters.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-1 border-t border-line/70 pt-2">
                      {voters.map((vs) => (
                        <span
                          key={vs}
                          className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2 py-0.5 text-[11px] font-bold text-ink"
                        >
                          <MoleAvatarArt avatarIndex={avatars[vs] ?? vs} size={16} />
                          {nameOf(vs)}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          {/* Skip vote card */}
          <div
            className={`tile p-3 ${
              pendingVote === "skip"
                ? "border-ink bg-surface-2 ring-2 ring-ink/15"
                : meeting.myVote === "skip"
                  ? "border-brand bg-brand-soft/60"
                  : ""
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-full bg-surface-2 text-ink">
                  <SkipForward size={17} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-extrabold text-ink">Skip Vote</p>
                  <p className="text-xs text-ink-2">
                    Not sure yet? No one is ejected if Skip leads or ties.
                  </p>
                </div>
              </div>

              {canVote ? (
                pendingVote === "skip" ? (
                  <div className="flex items-center gap-2">
                    <Button
                      size="md"
                      className="min-h-9 px-3 py-1.5 text-xs"
                      onClick={() => {
                        onVote("skip");
                        setPendingVote(null);
                      }}
                    >
                      Confirm Skip
                    </Button>
                    <Button
                      size="md"
                      variant="ghost"
                      className="min-h-9 px-3 py-1.5 text-xs"
                      onClick={() => setPendingVote(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <Button
                    size="md"
                    variant="secondary"
                    className="min-h-9 px-3 py-1.5 text-xs"
                    onClick={() => setPendingVote("skip")}
                  >
                    Vote Skip
                  </Button>
                )
              ) : meeting.myVote === "skip" ? (
                <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-extrabold text-brand-strong">
                  You voted Skip
                </span>
              ) : isReveal && (meeting.tally?.skip ?? 0) > 0 ? (
                <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-extrabold text-ink tabular-nums">
                  {meeting.tally?.skip ?? 0} skipped
                </span>
              ) : null}
            </div>

            {isReveal && votersFor("skip").length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1 border-t border-line/70 pt-2">
                {votersFor("skip").map((vs) => (
                  <span
                    key={vs}
                    className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2 py-0.5 text-[11px] font-bold text-ink"
                  >
                    <MoleAvatarArt avatarIndex={avatars[vs] ?? vs} size={16} />
                    {nameOf(vs)}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </section>

        {/* Right: Witness Clues & 2-Tap Quick-Clue Builder */}
        <aside className="min-w-0 space-y-3">
          <div className="tile flex flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-3.5 py-2.5">
              <h3 className="flex items-center gap-1.5 font-display text-sm font-extrabold text-ink">
                <ShieldAlert size={15} className="text-(--g)" aria-hidden="true" />
                Witness Clues
              </h3>
              <span className="text-[11px] font-bold text-ink-2">
                {meeting.clues.length} posted
              </span>
            </div>

            <div className="max-h-64 space-y-2 overflow-y-auto bg-paper/60 p-3">
              {meeting.clues.length === 0 ? (
                <p className="py-5 text-center text-xs text-ink-2">
                  No clues yet. Drop a Quick Clue below or open room chat to debate!
                </p>
              ) : (
                meeting.clues.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-start gap-2 rounded-control border border-line bg-surface px-2.5 py-2 text-xs shadow-2xs"
                  >
                    <MoleAvatarArt
                      avatarIndex={avatars[c.by] ?? c.by}
                      size={26}
                      className="mt-0.5 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-extrabold text-ink">{nameOf(c.by)}</p>
                      <p className="leading-snug text-ink-2">{formatMoleClue(c, nameOf, map)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* 2-Tap Quick-Clue Builder */}
            {canPostClue ? (
              <div className="space-y-2.5 border-t border-line bg-surface p-3">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-bold tracking-wide text-ink-2 uppercase">
                    2-Tap Quick Clue
                  </p>
                  <span className="text-[11px] font-semibold text-ink-2">
                    {3 - myCluesUsed} left
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {MOLE_CLUE_PRESETS.map((p) => {
                    const active = clueKind === p.kind;
                    return (
                      <button
                        key={p.kind}
                        type="button"
                        onClick={() => {
                          if (!p.needsTarget && !p.needsRoom) {
                            onClue(p.kind);
                            setClueKind(null);
                          } else {
                            setClueKind(active ? null : p.kind);
                            setClueTarget(null);
                            setClueRoom(null);
                          }
                        }}
                        className={`rounded-control border px-2.5 py-1.5 text-left text-xs font-bold transition-colors ${
                          active
                            ? "border-(--g) bg-(--g-soft) text-(--g)"
                            : "border-line bg-paper text-ink hover:border-line-edge"
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>

                {activePreset ? (
                  <div className="space-y-2 rounded-control border border-(--g)/30 bg-(--g-soft)/45 p-2.5">
                    {activePreset.needsTarget ? (
                      <div>
                        <p className="mb-1 text-[11px] font-bold text-ink-2">Who?</p>
                        <div className="flex flex-wrap gap-1">
                          {view.players
                            .filter((p) => p.seat !== you)
                            .map((p) => (
                              <button
                                key={p.seat}
                                type="button"
                                onClick={() => setClueTarget(p.seat)}
                                className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${
                                  clueTarget === p.seat
                                    ? "border-(--g) bg-(--g) text-white"
                                    : "border-line bg-surface text-ink"
                                }`}
                              >
                                {nameOf(p.seat)}
                              </button>
                            ))}
                        </div>
                      </div>
                    ) : null}

                    {activePreset.needsRoom ? (
                      <div>
                        <p className="mb-1 text-[11px] font-bold text-ink-2">Which room?</p>
                        <div className="flex flex-wrap gap-1">
                          {map.rooms.map((rm) => (
                            <button
                              key={rm.id}
                              type="button"
                              onClick={() => setClueRoom(rm.id)}
                              className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${
                                clueRoom === rm.id
                                  ? "border-(--g) bg-(--g) text-white"
                                  : "border-line bg-surface text-ink"
                              }`}
                            >
                              {rm.short}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    <Button
                      block
                      size="md"
                      className="min-h-9 py-1.5 text-xs"
                      disabled={
                        (activePreset.needsTarget && clueTarget === null) ||
                        (activePreset.needsRoom && !clueRoom)
                      }
                      onClick={submitClue}
                    >
                      <Send size={13} aria-hidden="true" /> Post Clue
                    </Button>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="flex items-start gap-2 rounded-card border border-line bg-surface px-3 py-2.5 text-xs text-ink-2">
            <MessageSquare size={15} className="mt-0.5 shrink-0 text-(--g)" aria-hidden="true" />
            <p>
              {view.chatMode === "clues_only"
                ? "Clues-only mode is on for this room — use Quick Clues above."
                : !myAlive && !isSpectator
                  ? "Ghost chat is live in the top-bar chat button. Alive players cannot read it."
                  : "Meeting chat is unlocked! Tap the top-bar chat icon to talk live."}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
