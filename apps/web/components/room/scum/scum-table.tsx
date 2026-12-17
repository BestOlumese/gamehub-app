"use client";

import {
  rankLabel,
  SCUM_BANTER,
  SCUM_DECREES,
  scumNaija,
  tierForPosition,
  titleForPosition,
  type ScumRules,
  type ScumView,
} from "@gamehub/engine/scum";
import type { ClientRoomMsg, SeatPublic } from "@gamehub/protocol";
import { Avatar } from "@gamehub/ui/data-display/avatar";
import {
  AlertTriangle,
  Bot,
  Check,
  Clock,
  Crown,
  Flame,
  Gavel,
  Lock,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRoom, type Snapshot } from "@/lib/room/store";
import { seatName } from "../rps/names";
import { sfx } from "../sounds";
import { ScumCardBackMini, ScumCardView, suitGlyphs } from "./card-view";
import { HandSummary } from "./hand-summary";
import { HandTray } from "./hand-tray";
import { ResultSheet } from "./result-sheet";
import { SwapStage } from "./swap-stage";

const BANTER_SHOW_MS = 2_800;
const BANTER_COOLDOWN_MS = 1_500;
const SWEEP_SHOW_MS = 2_200;

type Props = { snap: Snapshot; send: (m: ClientRoomMsg) => void };

function OpponentCard({
  seat,
  seats,
  view,
  rules,
  banterBubble,
  sweeping,
}: {
  seat: number;
  seats: SeatPublic[];
  view: ScumView;
  rules: ScumRules;
  banterBubble: string | null;
  sweeping: boolean;
}) {
  const rec = seats[seat];
  const prevPos = view.prevOrder.indexOf(seat);
  const tier = prevPos >= 0 ? tierForPosition(prevPos, view.players) : null;
  const title = prevPos >= 0 ? titleForPosition(prevPos, view.players, rules.titlePack) : null;
  const count = view.handCounts[seat] ?? 0;
  const isTurn = view.phase === "play" && view.turn === seat;
  const passed = view.passed.includes(seat);
  const cleanIdx = view.finishedClean.indexOf(seat);
  const fouled = view.fouledThisHand.includes(seat);
  const isMaster = tier === "master";
  const isScum = tier === "scum";

  return (
    <div
      className={`relative flex flex-col items-center gap-1 rounded-[16px] border px-2 py-2 text-center transition-colors ${
        isTurn
          ? "border-(--g) bg-(--g-soft) shadow-sm ring-2 ring-(--g)/20"
          : isMaster && rules.hostelFlair
            ? "border-accent/60 bg-surface"
            : "border-line bg-surface/95"
      }`}
    >
      {/* Live zero-write hostel banter bubble */}
      {banterBubble ? (
        <div
          role="status"
          className="scum-play absolute -top-6 left-1/2 z-20 max-w-[140px] -translate-x-1/2 truncate rounded-full border border-(--g)/35 bg-surface px-2.5 py-0.5 text-[11px] font-extrabold text-ink shadow-md"
        >
          &ldquo;{banterBubble}&rdquo;
        </div>
      ) : null}

      {/* Scum Sweep animation cue on pile clears */}
      {sweeping && isScum && rules.hostelFlair ? (
        <div className="scum-burn absolute -top-2.5 right-1 z-10 rounded-full bg-accent px-1.5 py-px text-[9px] font-extrabold text-ink shadow-sm">
          Sweeping!
        </div>
      ) : null}

      <div className="relative">
        {isMaster && rules.hostelFlair ? (
          <Crown
            size={15}
            fill="currentColor"
            className="absolute -top-3 left-1/2 -translate-x-1/2 text-accent"
            aria-label="Master"
          />
        ) : null}
        {rec?.userId ? (
          <Avatar username={rec.name} image={rec.avatar} size={34} />
        ) : (
          <span className="grid size-[34px] place-items-center rounded-full bg-surface-2 text-ink-2">
            <Bot size={16} aria-hidden="true" />
          </span>
        )}
      </div>

      <p className="max-w-full truncate text-[11px] leading-tight font-bold text-ink sm:text-xs">
        {seatName(seats, seat)}
      </p>

      {title ? (
        <span
          className={`rounded-full px-1.5 py-px text-[9px] font-extrabold ${
            isMaster
              ? "bg-accent-soft text-ink"
              : isScum
                ? "bg-surface-2 text-ink-2"
                : "bg-(--g-soft) text-(--g)"
          }`}
        >
          {title}
        </span>
      ) : null}

      <div className="flex items-center justify-center gap-1.5 text-[10px] font-bold text-ink-2 tabular-nums">
        {count === 0 ? (
          fouled ? (
            <span className="inline-flex items-center gap-0.5 text-danger-strong">
              <AlertTriangle size={10} aria-hidden="true" /> Foul
            </span>
          ) : (
            <span className="inline-flex items-center gap-0.5 text-brand-strong">
              <Check size={10} aria-hidden="true" /> #{cleanIdx + 1}
            </span>
          )
        ) : (
          <>
            <span className="inline-flex items-center gap-0.5 text-ink">
              <ScumCardBackMini width={11} /> {count}
            </span>
            {passed ? (
              <span className="rounded bg-surface-2 px-1 py-px text-[9px] text-ink-2">Pass</span>
            ) : null}
          </>
        )}
        <span>· {view.scores[seat] ?? 0}p</span>
      </div>
    </div>
  );
}

/** Responsive Master & Scum (President) studio card table for 3–8 players. */
export default function ScumTable({ snap, send }: Props) {
  const view = snap.view as ScumView | null;
  const rules: ScumRules = { ...scumNaija, ...(snap.room.rules as Partial<ScumRules>) };
  const offset = useRoom((s) => s.offset);
  const events = useRoom((s) => s.events);
  const soundOn = useRoom((s) => s.soundOn);

  const [now, setNow] = useState(() => Date.now());
  const [lastBanterAt, setLastBanterAt] = useState(0);

  const seqRef = useRef(0);
  const lastSoundNRef = useRef(0);

  useEffect(() => {
    if (!view || view.phase === "ended") return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [view]);

  useEffect(() => {
    if (!soundOn || events.length === 0) return;
    const latest = events.at(-1);
    if (!latest || latest.n <= lastSoundNRef.current) return;
    lastSoundNRef.current = latest.n;
    const e = latest.e as { type?: string; reason?: string; isBomb?: boolean };
    if (e.type === "revolution") sfx.scumRevolution();
    else if (e.type === "pile_cleared") {
      if (e.reason === "bomb") sfx.scumBomb();
      else sfx.scumBurn();
    } else if (e.type === "cards_played") {
      if (e.isBomb) sfx.scumBomb();
      else sfx.scumPlay();
    } else if (e.type === "passed") sfx.scumPass();
    else if (e.type === "power_foul") sfx.falseAlarm();
    else if (e.type === "tax_returned" || e.type === "swap_started") sfx.scumTax();
    else if (e.type === "banter") sfx.tellTap();
  }, [events, soundOn]);

  const act = useCallback(
    (action: Record<string, unknown>) => {
      send({
        t: "act",
        id: `sc-${++seqRef.current}-${Date.now().toString(36)}`,
        v: snap.v,
        a: action,
      });
    },
    [send, snap.v],
  );

  const banterBySeat = useMemo(() => {
    const map = new Map<number, string>();
    const serverNow = now + offset;
    for (const item of events) {
      const e = item.e as { type?: string; seat?: number; text?: string; at?: number };
      if (
        e.type === "banter" &&
        typeof e.seat === "number" &&
        typeof e.text === "string" &&
        typeof e.at === "number" &&
        serverNow - e.at <= BANTER_SHOW_MS
      ) {
        map.set(e.seat, e.text);
      }
    }
    return map;
  }, [events, now, offset]);

  if (!view) return null;

  const serverNow = now + offset;
  const secondsLeft = view.phaseEndsAt
    ? Math.max(0, Math.ceil((view.phaseEndsAt - serverNow) / 1000))
    : 0;
  const you = view.you;
  const eightClearActive = rules.eightClear || view.decree === "eight_clear";
  const top = view.pile.at(-1) ?? null;

  // Arrange opponents clockwise starting after `you` (or all seats if spectator)
  const opponentSeats: number[] = [];
  if (you === null) {
    for (let i = 0; i < view.players; i++) opponentSeats.push(i);
  } else {
    for (let step = 1; step < view.players; step++) {
      opponentSeats.push((you + step) % view.players);
    }
  }

  const myPrevPos = you !== null ? view.prevOrder.indexOf(you) : -1;
  const myTitle =
    myPrevPos >= 0 ? titleForPosition(myPrevPos, view.players, rules.titlePack) : null;
  const myTier = myPrevPos >= 0 ? tierForPosition(myPrevPos, view.players) : null;
  const myFinishedIdx = you !== null ? view.finishedClean.indexOf(you) : -1;
  const myFouled = you !== null && view.fouledThisHand.includes(you);
  const myBanter = you !== null ? (banterBySeat.get(you) ?? null) : null;

  const recentClear =
    view.lastClear && serverNow - view.lastClear.at <= SWEEP_SHOW_MS ? view.lastClear : null;
  const banterCooling = now - lastBanterAt < BANTER_COOLDOWN_MS;
  const decreeInfo =
    view.decree !== "normal" ? (SCUM_DECREES.find((d) => d.id === view.decree) ?? null) : null;

  const clearBannerText = (reason: NonNullable<ScumView["lastClear"]>["reason"]) => {
    if (reason === "bomb") return "4-OF-A-KIND BOMB!";
    if (reason === "eight") return "8-CLEAR — PILE BURNED!";
    if (reason === "four_row") return "4 IN A ROW — BURN!";
    if (reason === "burn") return "BURN — TABLE CLEARED!";
    return "ALL PASSED — FRESH LEAD";
  };

  function sendBanter(id: string) {
    if (you === null || banterCooling || !rules.hostelFlair) return;
    setLastBanterAt(now);
    send({ t: "banter", line: id });
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-2.5 px-2.5 pt-2.5 pb-4 sm:gap-3 sm:px-4 sm:pt-3">
      {/* ── TOP STUDIO HUD ── */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[18px] border border-line bg-surface/95 px-3 py-2 shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="rounded-full bg-(--g) px-2.5 py-0.5 font-display font-extrabold text-white tabular-nums">
            {rules.matchMode === "points"
              ? `Hand ${view.hand}/${rules.hands}`
              : `Hand ${view.hand} · First to ${rules.masterTarget}×`}
          </span>

          {view.revolution ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-accent/60 bg-accent-soft px-2.5 py-0.5 text-[11px] font-extrabold text-ink">
              <RefreshCw size={11} aria-hidden="true" /> REVOLUTION (3s HIGH)
            </span>
          ) : null}

          {view.lockedSuits ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-brand/40 bg-brand-soft px-2.5 py-0.5 text-[11px] font-extrabold text-brand-strong">
              <Lock size={11} aria-hidden="true" /> Suit Lock: {suitGlyphs(view.lockedSuits)}
            </span>
          ) : null}

          {decreeInfo ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-(--g)/30 bg-(--g-soft) px-2.5 py-0.5 text-[11px] font-extrabold text-(--g)">
              <Gavel size={11} aria-hidden="true" /> {decreeInfo.label}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-ink-2 tabular-nums">
          {view.phase === "play" ? (
            <span className="max-w-[140px] truncate text-ink">
              {view.turn === you ? "Your turn" : `${seatName(snap.seats, view.turn)}'s turn`}
            </span>
          ) : null}
          {view.phase !== "ended" ? (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                secondsLeft <= 4 && view.phase === "play"
                  ? "bg-danger-soft text-danger-strong"
                  : "bg-surface-2 text-ink"
              }`}
            >
              <Clock size={12} aria-hidden="true" />
              {secondsLeft}s
            </span>
          ) : null}
        </div>
      </div>

      {/* ── OPPONENTS & HIERARCHY RIM ── */}
      {view.phase !== "swap" && view.phase !== "hand_end" ? (
        <div
          className={`grid gap-1.5 sm:gap-2.5 ${
            opponentSeats.length <= 2
              ? "grid-cols-2"
              : opponentSeats.length === 3
                ? "grid-cols-3"
                : "grid-cols-3 sm:grid-cols-4"
          }`}
        >
          {opponentSeats.map((s) => (
            <OpponentCard
              key={s}
              seat={s}
              seats={snap.seats}
              view={view}
              rules={rules}
              banterBubble={banterBySeat.get(s) ?? null}
              sweeping={!!recentClear}
            />
          ))}
        </div>
      ) : null}

      {/* ── CENTER STAGE: SWAP / HAND SUMMARY / LIVE TRICK PILE ── */}
      <div className="flex flex-1 flex-col justify-center">
        {view.phase === "swap" ? (
          <SwapStage
            view={view}
            rules={rules}
            seats={snap.seats}
            secondsLeft={secondsLeft}
            onReturnTax={(cards, decree) =>
              act({ type: "return_tax", cards, ...(decree ? { decree } : {}) })
            }
            onSetDecree={(decree) => act({ type: "set_decree", decree })}
          />
        ) : view.phase === "hand_end" && view.lastSummary ? (
          <HandSummary
            summary={view.lastSummary}
            rules={rules}
            seats={snap.seats}
            scores={view.scores}
            secondsLeft={secondsLeft}
          />
        ) : (
          <div className="rounded-[24px] border border-line bg-surface/92 p-3 shadow-sm sm:p-5">
            <div
              className={`flex min-h-[156px] flex-col items-center justify-center rounded-[18px] border border-(--g)/18 bg-(--g-soft)/55 px-3 py-4 text-center sm:min-h-[188px] ${recentClear ? "scum-burn" : ""}`}
            >
              {top ? (
                <div className="scum-play space-y-2.5">
                  <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs font-bold text-ink-2">
                    <span className="text-ink">{seatName(snap.seats, top.seat)}</span>
                    <span>
                      played {top.count}× {rankLabel(top.rank)}
                    </span>
                    {top.isBomb ? (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-extrabold text-ink">
                        <Flame size={11} aria-hidden="true" /> BOMB
                      </span>
                    ) : null}
                  </div>

                  {/* Staggered cards on table */}
                  <div className="flex items-center justify-center">
                    {top.cards.map((cid, idx) => (
                      <div
                        key={cid}
                        className={idx > 0 ? "-ml-4 sm:-ml-3" : ""}
                        style={{
                          transform: `rotate(${(idx - (top.cards.length - 1) / 2) * 5}deg)`,
                        }}
                      >
                        <ScumCardView
                          id={cid}
                          width={64}
                          revolution={view.revolution}
                          eightClear={eightClearActive}
                        />
                      </div>
                    ))}
                  </div>

                  <p className="text-[11px] font-semibold text-ink-2">
                    {view.pile.length} {view.pile.length === 1 ? "play" : "plays"} on pile ·{" "}
                    {rules.passMode === "hard"
                      ? `${view.passed.length} passed`
                      : "Soft pass active"}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {recentClear ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-3 py-1 text-xs font-extrabold text-ink">
                      <Sparkles size={13} aria-hidden="true" />
                      {clearBannerText(recentClear.reason)}
                    </span>
                  ) : null}
                  <p className="font-display text-base font-extrabold text-ink sm:text-lg">
                    {view.turn === you
                      ? view.mustIncludeThreeClubs
                        ? "You hold 3♣ — lead the opening play!"
                        : "Table is clear — lead any matching set!"
                      : `${seatName(snap.seats, view.turn)} leads the next trick`}
                  </p>
                  <p className="text-xs font-medium text-ink-2">
                    {view.revolution
                      ? "Revolution active: 3 is highest, 2 is lowest."
                      : "Card order: 3 (low) → A → 2 (highest)."}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── BOTTOM STUDIO HAND & BANTER DOCK ── */}
      {you !== null && view.phase === "play" ? (
        <div className="relative space-y-2.5 rounded-[22px] border border-line bg-surface p-3 shadow-md sm:p-4">
          {myBanter ? (
            <div className="scum-play absolute -top-6 right-4 z-20 rounded-full border border-(--g)/35 bg-surface px-3 py-0.5 text-xs font-extrabold text-ink shadow-md">
              &ldquo;{myBanter}&rdquo;
            </div>
          ) : null}

          {/* Your personal rank & score strip + Hostel Banter quick pills */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 pb-2 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-ink">
              {myTier === "master" && rules.hostelFlair ? (
                <Crown size={14} fill="currentColor" className="text-accent" aria-hidden="true" />
              ) : null}
              <span>You</span>
              {myTitle ? (
                <span className="rounded-full bg-(--g-soft) px-2 py-0.5 text-[11px] font-extrabold text-(--g)">
                  {myTitle}
                </span>
              ) : null}
              <span className="text-ink-2 tabular-nums">· {view.scores[you] ?? 0} pts</span>
            </div>

            {rules.hostelFlair ? (
              <div className="flex max-w-full items-center gap-1 overflow-x-auto">
                {SCUM_BANTER.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    disabled={banterCooling}
                    onClick={() => sendBanter(b.id)}
                    className="shrink-0 rounded-full border border-line bg-paper px-2 py-0.5 text-[11px] font-bold text-ink hover:border-line-edge hover:bg-surface-2 disabled:opacity-45"
                  >
                    {b.text}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {view.myHand.length === 0 ? (
            <div className="rounded-card border border-line bg-paper px-4 py-5 text-center">
              {myFouled ? (
                <>
                  <p className="font-display text-base font-extrabold text-danger-strong">
                    Power-card finish foul!
                  </p>
                  <p className="mt-0.5 text-xs text-ink-2">
                    You finished on a power card and drop to Scum for next hand. Waiting for the
                    table to wrap up…
                  </p>
                </>
              ) : (
                <>
                  <p className="font-display text-base font-extrabold text-brand-strong">
                    Hand empty! Finished #{myFinishedIdx + 1} (
                    {titleForPosition(Math.max(0, myFinishedIdx), view.players, rules.titlePack)})
                  </p>
                  <p className="mt-0.5 text-xs text-ink-2">
                    Sit back and watch the rest of the table fight to avoid Scum.
                  </p>
                </>
              )}
            </div>
          ) : (
            <HandTray
              view={view}
              rules={rules}
              onPlay={(cards) => act({ type: "play", cards })}
              onPass={() => act({ type: "pass" })}
            />
          )}
        </div>
      ) : null}

      {/* End-of-match podium */}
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
