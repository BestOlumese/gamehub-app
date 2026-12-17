"use client";

import {
  allowedBuiltInSignals,
  handProgress,
  hasFourOfAKind,
  JACKPOT_LETTERS,
  jackpotNaija,
  PAIR_COLOURS,
  PAIR_NAMES,
  partnerOf,
  signalInfo,
  teamOf,
  teamSeats,
  type JackpotPublicTell,
  type JackpotRules,
  type JackpotSignalId,
  type JackpotView,
} from "@gamehub/engine/jackpot";
import type { ClientRoomMsg, SeatPublic } from "@gamehub/protocol";
import { Button } from "@gamehub/ui/forms/button";
import {
  Check,
  Clock,
  Eye,
  Lock,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Send,
  Sparkles,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRoom, type Snapshot } from "@/lib/room/store";
import { seatName } from "../rps/names";
import { sfx } from "../sounds";
import { cardAriaLabel, CardBackMini, CardView, groupLabel } from "./card-view";
import { HuddleSheet } from "./huddle-sheet";
import { PortraitSvg } from "./portrait-svg";
import { ResultSheet } from "./result-sheet";
import { RevealOverlay } from "./reveal-overlay";
import { SuspectSheet } from "./suspect-sheet";

const TELL_SHOW_MS = 2_800;
const TELL_COOLDOWN_MS = 1_200;

type Props = { snap: Snapshot; send: (m: ClientRoomMsg) => void };

function SeatPod({
  seat,
  seats,
  view,
  rules,
  activeTell,
  isPartner,
  compact,
}: {
  seat: number;
  seats: SeatPublic[];
  view: JackpotView;
  rules: JackpotRules;
  activeTell: JackpotPublicTell | null;
  isPartner: boolean;
  compact: boolean;
}) {
  const team = teamOf(seat, view.players);
  const color = PAIR_COLOURS[team] ?? "#9E4B18";
  const count = view.handCounts[seat] ?? 4;
  const isTurn =
    view.phase === "play" &&
    (rules.passMode === "simultaneous" ? !view.passPicked[seat] : view.holder === seat);
  const info = activeTell ? signalInfo(activeTell.signal) : null;
  const bubbleText = activeTell
    ? activeTell.text
      ? activeTell.text
      : info?.banterText
        ? info.banterText
        : info?.category === "fidget"
          ? info.short
          : null
    : null;
  const signaled = !!view.signaledThisRound[seat];

  return (
    <div
      className={`relative flex flex-col items-center gap-1 rounded-[16px] border px-1.5 py-1.5 transition-colors sm:px-2.5 ${isTurn ? "border-(--g) bg-(--g-soft)/75 shadow-sm" : "border-line bg-surface/95"} ${compact ? "w-[78px] sm:w-[116px]" : "w-[82px] sm:w-[134px]"}`}
    >
      {/* Live banter / fidget bubble */}
      {bubbleText ? (
        <div
          role="status"
          className="jp-slam absolute -top-7 left-1/2 z-10 max-w-[136px] -translate-x-1/2 truncate rounded-full border border-(--g)/35 bg-surface px-2.5 py-0.5 text-[11px] font-extrabold text-ink shadow-md"
        >
          &ldquo;{bubbleText}&rdquo;
        </div>
      ) : null}

      <div className="relative">
        <PortraitSvg
          seat={seat}
          pairColor={color}
          activeSignal={activeTell?.signal ?? null}
          idleFidgets={rules.idleFidgets && view.phase === "play"}
          size={compact ? 38 : 42}
        />
        {isPartner ? (
          <span
            className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full px-1.5 py-px text-[9px] font-extrabold tracking-wide text-white uppercase shadow-sm"
            style={{ backgroundColor: color }}
          >
            Partner
          </span>
        ) : null}
        {signaled && !isPartner ? (
          <span
            title="Signaled this round"
            className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full border-2 border-surface bg-accent"
          />
        ) : null}
      </div>

      <p className="max-w-full truncate text-center text-[11px] leading-tight font-bold text-ink sm:text-xs">
        {seatName(seats, seat)}
      </p>

      <div className="flex items-center gap-1 text-[10px] font-bold text-ink-2 tabular-nums">
        <CardBackMini width={12} />
        <span>{count}</span>
        {isTurn && rules.passMode !== "simultaneous" ? (
          <span className="rounded-full bg-(--g) px-1.5 py-px text-[9px] font-extrabold text-white">
            PASS
          </span>
        ) : rules.passMode === "simultaneous" && view.passPicked[seat] ? (
          <span className="inline-flex items-center gap-0.5 text-brand-strong">
            <Check size={10} aria-hidden="true" /> Set
          </span>
        ) : null}
      </div>
    </div>
  );
}

/** Responsive Jackpot studio table for 4, 6, or 8 players (2–4 opposite pairs). */
export default function JackpotTable({ snap, send }: Props) {
  const view = snap.view as JackpotView | null;
  const rules: JackpotRules = { ...jackpotNaija, ...(snap.room.rules as Partial<JackpotRules>) };
  const offset = useRoom((s) => s.offset);
  const events = useRoom((s) => s.events);
  const soundOn = useRoom((s) => s.soundOn);

  const [now, setNow] = useState(() => Date.now());
  const [suspectOpen, setSuspectOpen] = useState(false);
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  const [lastTellSentAt, setLastTellSentAt] = useState(0);
  const [customDraft, setCustomDraft] = useState("");
  const [customOpen, setCustomOpen] = useState(false);

  const seqRef = useRef(0);
  const lastSoundNRef = useRef(0);

  // Smooth countdown & micro-tell animation tick (250 ms)
  useEffect(() => {
    if (!view || view.phase === "ended") return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [view]);

  // Trigger audio cues from incoming events without calling setState
  useEffect(() => {
    if (!soundOn || events.length === 0) return;
    const latest = events.at(-1);
    if (!latest || latest.n <= lastSoundNRef.current) return;
    lastSoundNRef.current = latest.n;
    const e = latest.e as { type?: string; kind?: string };
    if (e.type === "tell") sfx.tellTap();
    else if (
      e.type === "card_passed" ||
      e.type === "simultaneous_pass" ||
      e.type === "center_swapped"
    )
      sfx.cardPass();
    else if (e.type === "reveal") {
      if (e.kind === "double_jackpot") sfx.doubleJackpot();
      else if (e.kind === "jackpot") sfx.jackpotWin();
      else if (e.kind === "suspect_caught") sfx.caughtAlarm();
      else if (e.kind === "suspect_wrong" || e.kind === "false_jackpot") sfx.falseAlarm();
    } else if (e.type === "suspect_wrong_continue") sfx.falseAlarm();
  }, [events, soundOn]);

  const act = useCallback(
    (action: Record<string, unknown>) => {
      send({
        t: "act",
        id: `jp-${++seqRef.current}-${Date.now().toString(36)}`,
        v: snap.v,
        a: action,
      });
    },
    [send, snap.v],
  );

  // Combine snapshot recentTells with live ephemeral `tell` events from the room store
  const activeTellBySeat = useMemo(() => {
    const map = new Map<number, JackpotPublicTell>();
    if (!view) return map;
    const serverNow = now + offset;
    const all: JackpotPublicTell[] = [...view.recentTells];
    for (const item of events) {
      const e = item.e as {
        type?: string;
        seat?: number;
        signal?: JackpotSignalId;
        text?: string;
        at?: number;
      };
      if (e.type === "tell" && typeof e.seat === "number" && e.signal && typeof e.at === "number") {
        all.push({
          id: 100_000 + item.n,
          seat: e.seat,
          signal: e.signal,
          ...(e.text ? { text: e.text } : {}),
          at: e.at,
        });
      }
    }
    for (const t of all) {
      if (serverNow - t.at > TELL_SHOW_MS) continue;
      const prev = map.get(t.seat);
      if (!prev || t.at >= prev.at) map.set(t.seat, t);
    }
    return map;
  }, [view, events, now, offset]);

  if (!view) return null;

  const serverNow = now + offset;
  const secondsLeft = view.phaseEndsAt
    ? Math.max(0, Math.ceil((view.phaseEndsAt - serverNow) / 1000))
    : 0;
  const you = view.you;
  const myTeam = view.myTeam;
  const myPartner = view.myPartner;
  const mySign = view.myTeamSign;
  const anchor = you ?? 0;
  const half = view.players / 2;
  const topSeat = partnerOf(anchor, view.players);
  const leftSeats: number[] = [];
  const rightSeats: number[] = [];
  for (let k = 1; k < half; k++) leftSeats.push((anchor + k) % view.players);
  for (let k = half + 1; k < view.players; k++) rightSeats.push((anchor + k) % view.players);
  // Display left side bottom→top (clockwise order) and right side top→bottom
  const leftOrdered = [...leftSeats].reverse();

  const myHand = view.myHand;
  const myHasFour = hasFourOfAKind(myHand);
  const progress = handProgress(myHand);
  const activeSelectedCard = selectedCard && myHand.includes(selectedCard) ? selectedCard : null;

  const isMyPassTurn =
    you !== null &&
    view.phase === "play" &&
    (rules.passMode === "simultaneous" ? view.myPendingPass === null : view.holder === you);

  // Suspect availability
  const suspectLimitHit =
    myTeam !== null &&
    rules.suspectLimit > 0 &&
    (view.suspectsUsed[myTeam] ?? 0) >= rules.suspectLimit;
  const suspectCooldownSec =
    view.mySuspectLockedUntil && view.mySuspectLockedUntil > serverNow
      ? Math.ceil((view.mySuspectLockedUntil - serverNow) / 1000)
      : 0;
  const canSuspect =
    you !== null &&
    view.phase === "play" &&
    !view.mySuspectRoundLocked &&
    !suspectLimitHit &&
    suspectCooldownSec === 0;

  // Highlight Jackpot button if partner just flashed our real secret sign!
  const partnerTell = myPartner !== null ? (activeTellBySeat.get(myPartner) ?? null) : null;
  const partnerFlashedReal =
    !!partnerTell &&
    !!mySign &&
    (partnerTell.signal === mySign.realSign ||
      (mySign.realSign === "custom" &&
        partnerTell.signal === "custom" &&
        partnerTell.text?.toLowerCase() === mySign.customWord?.toLowerCase()));

  // Quick signal strip: put our Real Sign first, Bait Sign second, then remaining allowed signals
  const builtIns = allowedBuiltInSignals(rules.signalPool);
  const orderedBuiltIns = [...builtIns].sort((a, b) => {
    const rank = (id: string) => (id === mySign?.realSign ? 0 : id === mySign?.fakeSign ? 1 : 2);
    return rank(a.id) - rank(b.id);
  });

  const tellCooling = now - lastTellSentAt < TELL_COOLDOWN_MS;

  function fireTell(signal: JackpotSignalId, text?: string) {
    if (you === null || view?.phase !== "play" || tellCooling) return;
    setLastTellSentAt(Date.now());
    send({ t: "tell", signal, ...(text ? { text } : {}) });
  }

  function handleCardClick(cardId: string) {
    if (you === null || view?.phase !== "play") return;
    if (rules.passMode === "relay") {
      if (view.holder !== you) return;
      if (rules.noPassBack && view.myBlockedCard === cardId && myHand.length > 1) return;
      act({ type: "pass", card: cardId });
      return;
    }
    if (rules.passMode === "simultaneous") {
      if (view.myPendingPass !== null) return;
      act({ type: "pass", card: cardId });
      return;
    }
    if (rules.passMode === "center_swap") {
      if (view.holder !== you) return;
      setSelectedCard((prev) => (prev === cardId ? null : cardId));
    }
  }

  function handleCenterSwap(centerIndex: number) {
    if (you === null || view?.phase !== "play" || view.holder !== you) return;
    const handCard = activeSelectedCard ?? myHand[0];
    if (!handCard) return;
    setSelectedCard(null);
    act({ type: "swap_center", handCard, centerIndex });
  }

  const flushNeeded = Math.ceil(view.players / 2);
  const iVotedFlush = you !== null && view.flushVotes.includes(you);
  const manySeats = view.players >= 6;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-2.5 px-2.5 pt-2.5 pb-4 sm:gap-3 sm:px-4 sm:pt-3">
      {/* ── TOP J-A-C-K-P-O-T SCOREBOARD STRIP ── */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[18px] border border-line bg-surface/95 px-3 py-2 shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {Array.from({ length: view.pairs }, (_, t) => {
            const score = view.scores[t] ?? 0;
            const color = PAIR_COLOURS[t] ?? "#9E4B18";
            const mine = t === myTeam;
            const [s1, s2] = teamSeats(t, view.players);
            return (
              <div
                key={t}
                title={`${PAIR_NAMES[t]}: ${seatName(snap.seats, s1)} & ${seatName(snap.seats, s2)}`}
                className={`flex items-center gap-1.5 rounded-full border px-2 py-1 text-xs ${mine ? "border-(--g) bg-(--g-soft)/70 font-bold" : "border-line bg-paper font-semibold"}`}
              >
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: color }}
                  aria-hidden="true"
                />
                <span className="text-[11px] font-extrabold text-ink">
                  {mine ? "You" : (PAIR_NAMES[t]?.replace("Pair ", "") ?? t + 1)}
                </span>
                {rules.targetScore === 7 ? (
                  <span className="flex gap-px font-display text-[10px] font-extrabold">
                    {JACKPOT_LETTERS.map((ch, idx) => (
                      <span
                        key={ch}
                        className={`grid size-4 place-items-center rounded-[4px] ${idx < score ? "text-white" : "bg-surface text-ink-2"}`}
                        style={idx < score ? { backgroundColor: color } : undefined}
                      >
                        {ch}
                      </span>
                    ))}
                  </span>
                ) : (
                  <span className="font-display text-xs font-extrabold text-ink tabular-nums">
                    {score}/{rules.targetScore}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-ink-2 tabular-nums">
          <span>R{view.round}</span>
          <span
            className="inline-flex items-center gap-1 rounded-full border border-line bg-paper px-2 py-0.5 text-[11px] text-ink"
            title={view.direction === 1 ? "Clockwise passing" : "Counter-clockwise passing"}
          >
            {view.direction === 1 ? (
              <RotateCw size={12} aria-hidden="true" />
            ) : (
              <RotateCcw size={12} aria-hidden="true" />
            )}
            {view.direction === 1 ? "CW" : "CCW"}
          </span>
          {view.phase !== "ended" ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-extrabold text-ink">
              <Clock size={12} aria-hidden="true" />
              {secondsLeft}s
            </span>
          ) : null}
        </div>
      </div>

      {/* ── CENTER STAGE: HUDDLE OR LIVE STUDIO CARD TABLE ── */}
      <div className="flex flex-1 flex-col justify-center">
        {view.phase === "huddle" ? (
          <HuddleSheet
            view={view}
            rules={rules}
            seats={snap.seats}
            secondsLeft={secondsLeft}
            onSetHuddle={(realSign, fakeSign, customWord) =>
              act({
                type: "set_huddle",
                realSign,
                ...(fakeSign !== undefined ? { fakeSign } : {}),
                ...(customWord !== undefined ? { customWord } : {}),
              })
            }
            onLock={() => act({ type: "lock_huddle" })}
          />
        ) : (
          <div className="relative rounded-[26px] border border-line bg-surface/90 p-2.5 shadow-sm sm:p-4">
            {/* Inner studio lounge felt rim */}
            <div className="rounded-[20px] border border-(--g)/18 bg-(--g-soft)/45 p-2.5 sm:p-4">
              {/* Top seat (Your Partner directly opposite!) */}
              <div className="flex justify-center">
                <SeatPod
                  seat={topSeat}
                  seats={snap.seats}
                  view={view}
                  rules={rules}
                  activeTell={activeTellBySeat.get(topSeat) ?? null}
                  isPartner={you !== null && topSeat === myPartner}
                  compact={manySeats}
                />
              </div>

              {/* Middle row: Left rivals · Center felt · Right rivals */}
              {view.phase === "reveal" && view.reveal ? (
                <div className="my-3">
                  <RevealOverlay
                    reveal={view.reveal}
                    seats={snap.seats}
                    secondsLeft={secondsLeft}
                  />
                </div>
              ) : (
                <div className="my-2.5 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1.5 sm:my-3 sm:gap-4">
                  <div className="flex flex-col gap-2">
                    {leftOrdered.map((s) => (
                      <SeatPod
                        key={s}
                        seat={s}
                        seats={snap.seats}
                        view={view}
                        rules={rules}
                        activeTell={activeTellBySeat.get(s) ?? null}
                        isPartner={false}
                        compact={manySeats}
                      />
                    ))}
                  </div>

                  {/* Center felt area */}
                  <div className="flex min-h-[112px] flex-col items-center justify-center rounded-[18px] border border-line/80 bg-surface/92 px-2 py-2.5 text-center shadow-sm sm:min-h-[140px] sm:px-4 sm:py-3">
                    {rules.passMode === "center_swap" ? (
                      <div className="space-y-2">
                        <p className="text-[10px] leading-tight font-bold tracking-wide text-ink-2 uppercase sm:text-[11px]">
                          {isMyPassTurn
                            ? activeSelectedCard
                              ? "Tap center to swap"
                              : "Pick hand card, then tap center"
                            : `${seatName(snap.seats, view.holder)}'s swap`}
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5">
                          {view.center.map((cardId, ci) => (
                            <button
                              key={`${cardId}-${ci}`}
                              type="button"
                              disabled={!isMyPassTurn}
                              aria-label={`Swap with ${cardAriaLabel(cardId)}`}
                              onClick={() => handleCenterSwap(ci)}
                              className={`rounded-[8px] transition-transform duration-(--dur-press) disabled:cursor-default ${isMyPassTurn ? "cursor-pointer hover:-translate-y-1 active:scale-95" : ""}`}
                            >
                              <CardView
                                id={cardId}
                                width={44}
                                highlight={isMyPassTurn && !!activeSelectedCard}
                              />
                            </button>
                          ))}
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-1.5 pt-0.5 text-[11px] font-semibold text-ink-2">
                          <span>Stock: {view.stockCount}</span>
                          {isMyPassTurn ? (
                            <button
                              type="button"
                              disabled={iVotedFlush}
                              onClick={() => act({ type: "vote_flush" })}
                              className="inline-flex items-center gap-1 rounded-full border border-line bg-paper px-2 py-0.5 text-[11px] font-bold text-ink hover:bg-surface-2 disabled:opacity-50"
                            >
                              <RefreshCw size={11} aria-hidden="true" />
                              Flush ({view.flushVotes.length}/{flushNeeded})
                            </button>
                          ) : view.flushVotes.length > 0 ? (
                            <span>
                              Flush: {view.flushVotes.length}/{flushNeeded}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    ) : rules.passMode === "simultaneous" ? (
                      <div className="space-y-1.5">
                        <p className="font-display text-sm font-extrabold text-ink sm:text-base">
                          1-2-3 Pass
                        </p>
                        <p className="text-[11px] leading-snug font-semibold text-ink-2 sm:text-xs">
                          {you === null
                            ? "Everyone is picking a card…"
                            : view.myPendingPass
                              ? "Card locked — waiting…"
                              : "Tap 1 card below to pass!"}
                        </p>
                        <div className="flex items-center justify-center gap-1.5">
                          {view.passPicked.map((picked, idx) => (
                            <span
                              key={idx}
                              className={`size-2.5 rounded-full border ${picked ? "border-brand bg-brand" : "border-line bg-surface-2"}`}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <div className="mx-auto inline-flex items-center gap-1 rounded-full bg-(--g-soft) px-2.5 py-0.5 text-[11px] font-extrabold whitespace-nowrap text-(--g) sm:text-xs">
                          {view.direction === 1 ? (
                            <RotateCw size={12} aria-hidden="true" />
                          ) : (
                            <RotateCcw size={12} aria-hidden="true" />
                          )}
                          5-Card Relay
                        </div>
                        <p className="font-display text-xs leading-snug font-extrabold text-ink sm:text-base">
                          {isMyPassTurn
                            ? "Your pass — tap a card"
                            : `${seatName(snap.seats, view.holder)}'s pass`}
                        </p>
                        <p className="text-[11px] leading-snug font-medium text-ink-2 sm:text-xs">
                          Watch portraits &amp; banter for signs.
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    {rightSeats.map((s) => (
                      <SeatPod
                        key={s}
                        seat={s}
                        seats={snap.seats}
                        view={view}
                        rules={rules}
                        activeTell={activeTellBySeat.get(s) ?? null}
                        isPartner={false}
                        compact={manySeats}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Subtle status badge for spectator's bottom seat */}
              {you === null ? (
                <div className="flex justify-center">
                  <SeatPod
                    seat={0}
                    seats={snap.seats}
                    view={view}
                    rules={rules}
                    activeTell={activeTellBySeat.get(0) ?? null}
                    isPartner={false}
                    compact={manySeats}
                  />
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>

      {/* ── BOTTOM STUDIO ACTION DOCK (Seated players during play) ── */}
      {you !== null && myTeam !== null && view.phase === "play" ? (
        <div className="space-y-2.5 rounded-[22px] border border-line bg-surface p-3 shadow-md sm:p-4">
          {/* Private secret-sign reminder + quick fire */}
          {mySign ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-(--g)/25 bg-(--g-soft)/65 px-3 py-1.5 text-xs">
              <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                <Lock size={12} className="shrink-0 text-(--g)" aria-hidden="true" />
                <span className="font-semibold text-ink-2">Your secret sign:</span>
                <button
                  type="button"
                  disabled={tellCooling}
                  onClick={() =>
                    fireTell(
                      mySign.realSign,
                      mySign.realSign === "custom" ? (mySign.customWord ?? undefined) : undefined,
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-(--g) px-2.5 py-0.5 text-[11px] font-extrabold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  {mySign.realSign === "custom" && mySign.customWord
                    ? `"${mySign.customWord}"`
                    : signalInfo(mySign.realSign).short}
                </button>
                {mySign.fakeSign ? (
                  <button
                    type="button"
                    disabled={tellCooling}
                    onClick={() => mySign.fakeSign && fireTell(mySign.fakeSign)}
                    className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2 py-0.5 text-[11px] font-bold text-ink hover:bg-surface-2 disabled:opacity-50"
                  >
                    Bait: {signalInfo(mySign.fakeSign).short}
                  </button>
                ) : null}
              </div>
              <span className="text-[11px] font-bold text-ink-2">
                {myHasFour ? (
                  <span className="text-brand-strong">4 of a kind ready!</span>
                ) : progress.group ? (
                  `${progress.count}/4 ${groupLabel(progress.group)}`
                ) : (
                  `${progress.count}/4`
                )}
              </span>
            </div>
          ) : null}

          {/* Big thumb-zone call buttons: JACKPOT! (+ 2× DOUBLE) & SUSPECT! */}
          <div className="flex items-stretch gap-2">
            <button
              type="button"
              onClick={() => act({ type: "call_jackpot", double: false })}
              className={`flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-control px-3 font-display text-base font-extrabold tracking-tight text-white shadow-sm transition-transform active:scale-[0.985] ${partnerFlashedReal ? "bg-brand ring-2 ring-brand/40" : "bg-(--g) hover:opacity-95"}`}
            >
              <Zap size={17} aria-hidden="true" />
              JACKPOT!
            </button>

            {rules.doubleJackpot && myHasFour ? (
              <button
                type="button"
                onClick={() => act({ type: "call_jackpot", double: true })}
                aria-label="Call Double Jackpot for 2 points"
                className="flex min-h-11 shrink-0 items-center justify-center gap-1 rounded-control border border-brand bg-brand-soft px-3 font-display text-sm font-extrabold text-brand-strong transition-colors hover:bg-brand hover:text-white"
              >
                <Sparkles size={15} aria-hidden="true" />
                2×
              </button>
            ) : null}

            <button
              type="button"
              disabled={!canSuspect}
              onClick={() => setSuspectOpen(true)}
              className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-control border-2 border-ink bg-surface px-3 font-display text-base font-extrabold tracking-tight text-ink transition-colors hover:bg-surface-2 active:scale-[0.985] disabled:opacity-40"
            >
              <Eye size={17} aria-hidden="true" />
              {view.mySuspectRoundLocked || suspectLimitHit
                ? "LOCKED"
                : suspectCooldownSec > 0
                  ? `WAIT ${suspectCooldownSec}s`
                  : "SUSPECT!"}
            </button>
          </div>

          {/* Scrollable Quick Tells / Banter / Fidgets strip (0 DB writes!) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {mySign?.realSign === "custom" && mySign.customWord ? (
              <button
                type="button"
                disabled={tellCooling}
                onClick={() => fireTell("custom", mySign.customWord ?? undefined)}
                className="shrink-0 rounded-full border border-(--g) bg-(--g-soft) px-2.5 py-1 text-xs font-extrabold text-(--g) transition-colors hover:bg-(--g) hover:text-white disabled:opacity-45"
              >
                &ldquo;{mySign.customWord}&rdquo;
              </button>
            ) : null}
            {orderedBuiltIns.map((sig) => {
              const isReal = sig.id === mySign?.realSign;
              const isFake = sig.id === mySign?.fakeSign;
              return (
                <button
                  key={sig.id}
                  type="button"
                  disabled={tellCooling}
                  onClick={() => fireTell(sig.id)}
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold transition-colors disabled:opacity-45 ${
                    isReal
                      ? "border-(--g) bg-(--g-soft) text-(--g) hover:bg-(--g) hover:text-white"
                      : isFake
                        ? "border-accent/60 bg-accent-soft text-ink hover:bg-accent/25"
                        : "border-line bg-paper text-ink hover:border-line-edge hover:bg-surface-2"
                  }`}
                >
                  {sig.short}
                </button>
              );
            })}
            {rules.customWord ? (
              <button
                type="button"
                onClick={() => setCustomOpen((o) => !o)}
                className="shrink-0 rounded-full border border-dashed border-line-edge bg-surface px-2.5 py-1 text-xs font-bold text-ink-2 hover:text-ink"
              >
                Say custom…
              </button>
            ) : null}
          </div>

          {customOpen && rules.customWord ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const clean = customDraft.trim().slice(0, 40);
                if (!clean) return;
                fireTell("custom", clean);
                setCustomDraft("");
                setCustomOpen(false);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={customDraft}
                maxLength={40}
                placeholder="Drop a quick banter line…"
                onChange={(e) => setCustomDraft(e.target.value)}
                className="h-9 min-w-0 flex-1 rounded-control border border-line bg-paper px-3 text-xs font-medium text-ink focus:border-brand focus:outline-none"
              />
              <Button
                type="submit"
                size="md"
                variant="secondary"
                disabled={!customDraft.trim() || tellCooling}
              >
                <Send size={13} aria-hidden="true" /> Say
              </Button>
            </form>
          ) : null}

          {/* Your interactive hand tray */}
          <div className="pt-0.5">
            <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-1.5 font-bold text-ink">
                <span>Your hand</span>
                {myHasFour ? (
                  <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-extrabold whitespace-nowrap text-brand-strong sm:text-[11px]">
                    4 OF A KIND!
                  </span>
                ) : null}
              </span>
              <span className="shrink-0 font-semibold text-ink-2">
                {rules.passMode === "relay"
                  ? isMyPassTurn
                    ? "Tap a card to pass"
                    : "Wait for pass"
                  : rules.passMode === "simultaneous"
                    ? view.myPendingPass
                      ? "Pass locked"
                      : "Tap 1 card to pass"
                    : isMyPassTurn
                      ? activeSelectedCard
                        ? "Now tap center card"
                        : "Pick card to swap"
                      : "Wait for swap"}
              </span>
            </div>

            <div className="flex items-end justify-center gap-1.5 sm:gap-2.5">
              {myHand.map((cardId) => {
                const blocked =
                  rules.passMode === "relay" &&
                  rules.noPassBack &&
                  view.myBlockedCard === cardId &&
                  myHand.length > 1;
                const picked =
                  (rules.passMode === "simultaneous" && view.myPendingPass === cardId) ||
                  (rules.passMode === "center_swap" && activeSelectedCard === cardId);
                const interactive = isMyPassTurn && !blocked;

                return (
                  <button
                    key={cardId}
                    type="button"
                    disabled={!interactive}
                    aria-label={
                      blocked
                        ? `${cardAriaLabel(cardId)} (just received, cannot pass right back)`
                        : `${cardAriaLabel(cardId)}${interactive ? " — tap to pass" : ""}`
                    }
                    onClick={() => handleCardClick(cardId)}
                    className={`group relative rounded-[9px] transition-transform duration-(--dur-press) focus-visible:outline-2 focus-visible:outline-brand ${
                      picked
                        ? "-translate-y-2.5 ring-2 ring-brand"
                        : interactive
                          ? "cursor-pointer hover:-translate-y-2 active:scale-95"
                          : "cursor-default"
                    }`}
                  >
                    <CardView
                      id={cardId}
                      width={myHand.length >= 5 ? 58 : 66}
                      highlight={myHasFour || picked}
                      muted={blocked}
                    />
                    {blocked ? (
                      <span className="absolute inset-x-0.5 bottom-1 rounded bg-ink/85 px-1 py-0.5 text-center text-[8px] font-extrabold text-white">
                        HOLD
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {/* Suspect opponent picker dialog */}
      <SuspectSheet
        open={suspectOpen}
        onClose={() => setSuspectOpen(false)}
        view={view}
        rules={rules}
        seats={snap.seats}
        onAccuse={(targetSeat) => {
          sfx.suspectSlam();
          act({ type: "call_suspect", targetSeat });
        }}
      />

      {/* End-of-game result sheet */}
      {snap.room.phase === "ended" && view.places ? (
        <ResultSheet
          snap={snap}
          view={view}
          rules={rules}
          onRematch={() => send({ t: "rematch" })}
        />
      ) : null}
    </div>
  );
}
