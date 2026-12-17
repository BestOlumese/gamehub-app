"use client";

import {
  BINGO_BANTER,
  bingoNaija,
  centerIndexFor,
  headerLettersFor,
  isValidBoard,
  MATCH_SERIES_LETTERS,
  type BingoBanterId,
  type BingoGridSize,
  type BingoRules,
  type BingoView,
} from "@gamehub/engine/bingo";
import type { ClientRoomMsg } from "@gamehub/protocol";
import { Button } from "@gamehub/ui/forms/button";
import {
  Bell,
  Check,
  Clock,
  Eye,
  EyeOff,
  Flame,
  Grid2x2,
  Megaphone,
  RotateCcw,
  RotateCw,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRoom, type Snapshot } from "@/lib/room/store";
import { seatName } from "../rps/names";
import { sfx } from "../sounds";
import { BIRO_INKS, getInk, readStoredInk, writeStoredInk, type BiroInkId } from "./ink";
import { PaperSheet } from "./paper-sheet";
import { PrepPanel } from "./prep-panel";
import { ResultSheet } from "./result-sheet";
import { ShowPapers } from "./show-papers";

const BANTER_TTL_MS = 3_000;
const BANTER_COOLDOWN_MS = 1_500;

type Props = { snap: Snapshot; send: (m: ClientRoomMsg) => void };

function localShuffle(
  board: readonly number[],
  freeCenter: boolean,
  gridSize: BingoGridSize,
): number[] {
  const center = freeCenter && gridSize % 2 === 1 ? centerIndexFor(gridSize) : -1;
  const nums = board.filter((_, idx) => idx !== center);
  // Standard local Fisher-Yates for client prep arrangement only (validated server-side on lock).
  for (let i = nums.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = nums[i] ?? 1;
    nums[i] = nums[j] ?? 1;
    nums[j] = tmp;
  }
  if (center < 0) return nums;
  return [...nums.slice(0, center), 0, ...nums.slice(center)];
}

/** Per-round interactive prep & play desk (remounted via `key={view.round}` on new rounds). */
function BingoRoundDesk({
  snap,
  view,
  rules,
  send,
  inkId,
  onPickInk,
}: {
  snap: Snapshot;
  view: BingoView;
  rules: BingoRules;
  send: (m: ClientRoomMsg) => void;
  inkId: BiroInkId;
  onPickInk: (id: BiroInkId) => void;
}) {
  const offset = useRoom((s) => s.offset);
  const events = useRoom((s) => s.events);
  const soundOn = useRoom((s) => s.soundOn);

  const ink = getInk(inkId);
  const mySeat: number | null = typeof snap.you === "number" ? snap.you : null;
  const isSpectator = mySeat === null;
  const myPlayer = mySeat !== null ? (view.players[mySeat] ?? null) : null;
  const centerIdx = view.freeCenter ? centerIndexFor(view.gridSize) : -1;

  // Local prep state (zero WS writes until Lock Sheet)
  const initialBlank = rules.prepMode === "blank";
  const [draftBoard, setDraftBoard] = useState<number[]>(() => {
    if (!view.myBoard) return [];
    if (!initialBlank) return [...view.myBoard];
    return view.myBoard.map((_, idx) => (idx === centerIdx ? 0 : -1));
  });
  const [isFillMode, setIsFillMode] = useState<boolean>(initialBlank);
  const [writeHistory, setWriteHistory] = useState<number[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [callsOpenMobile, setCallsOpenMobile] = useState(false);

  const [now, setNow] = useState(() => Date.now());
  const [lastBanterAt, setLastBanterAt] = useState(0);

  const seqRef = useRef(0);
  const lastSoundNRef = useRef(0);
  const prevMyLinesRef = useRef(view.myLines.length);

  // Smooth countdown tick (250 ms)
  useEffect(() => {
    if (view.phase === "ended") return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [view.phase]);

  // Web Audio feedback for incoming calls, lines, double strikes & shouts
  useEffect(() => {
    const currentLines = view.myLines.length;
    const gained = currentLines - prevMyLinesRef.current;
    prevMyLinesRef.current = currentLines;
    if (soundOn && gained >= 2) {
      sfx.bingoDouble();
    } else if (soundOn && gained === 1) {
      sfx.bingoLine();
    }
  }, [view.myLines.length, soundOn]);

  useEffect(() => {
    if (!soundOn || events.length === 0) return;
    const latest = events.at(-1);
    if (!latest || latest.n <= lastSoundNRef.current) return;
    lastSoundNRef.current = latest.n;
    const e = latest.e as { type?: string };
    if (e.type === "called") sfx.bingoCall();
    else if (e.type === "shouted" || e.type === "round_won") sfx.bingoShout();
    else if (e.type === "sheet_ready") sfx.bingoReady();
  }, [events, soundOn]);

  const act = useCallback(
    (action: Record<string, unknown>) => {
      send({
        t: "act",
        id: `bg-${++seqRef.current}-${Date.now().toString(36)}`,
        v: snap.v,
        a: action,
      });
    },
    [send, snap.v],
  );

  // Latest live banter bubble per seat (filtered by TTL against `now`)
  const banterBySeat = useMemo(() => {
    const map = new Map<number, string>();
    const serverClock = now + offset;
    for (let i = events.length - 1; i >= 0; i--) {
      const ev = events[i];
      if (!ev) continue;
      const e = ev.e as { type?: string; seat?: number; text?: string; at?: number };
      if (e.type !== "banter" || typeof e.seat !== "number" || typeof e.text !== "string") continue;
      const at = typeof e.at === "number" ? e.at : serverClock;
      if (serverClock - at > BANTER_TTL_MS) continue;
      if (!map.has(e.seat)) map.set(e.seat, e.text);
    }
    return map;
  }, [events, now, offset]);

  const calledSet = useMemo(() => new Set(view.called), [view.called]);
  const oneAwaySet = useMemo(() => new Set(view.myOneAway), [view.myOneAway]);

  const secondsLeft = useMemo(() => {
    if (view.phaseEndsAt === null) return null;
    const serverNow = now + offset;
    return Math.max(0, Math.ceil((view.phaseEndsAt - serverNow) / 1000));
  }, [view.phaseEndsAt, now, offset]);

  // Prep helpers
  const filledCount = useMemo(
    () => draftBoard.reduce((acc, v) => acc + (v > 0 ? 1 : 0), 0),
    [draftBoard],
  );
  const nextWriteNumber = filledCount + 1;

  function handlePrepCellClick(cellIdx: number, val: number) {
    if (view.phase !== "prep" || myPlayer?.ready || cellIdx === centerIdx) return;
    if (isFillMode) {
      if (val > 0 || nextWriteNumber > view.maxNumber) return;
      const next = [...draftBoard];
      next[cellIdx] = nextWriteNumber;
      setDraftBoard(next);
      setWriteHistory((h) => [...h, cellIdx]);
      return;
    }
    // Swap mode
    if (selectedIndex === null) {
      setSelectedIndex(cellIdx);
      return;
    }
    if (selectedIndex === cellIdx) {
      setSelectedIndex(null);
      return;
    }
    const next = [...draftBoard];
    const a = next[selectedIndex];
    const b = next[cellIdx];
    if (a !== undefined && b !== undefined) {
      next[selectedIndex] = b;
      next[cellIdx] = a;
      setDraftBoard(next);
    }
    setSelectedIndex(null);
  }

  function handleShuffle() {
    if (!view.myBoard) return;
    const base = isValidBoard(draftBoard, view.gridSize, view.freeCenter)
      ? draftBoard
      : view.myBoard;
    setDraftBoard(localShuffle(base, view.freeCenter, view.gridSize));
    setIsFillMode(false);
    setWriteHistory([]);
    setSelectedIndex(null);
  }

  function handleStartBlank() {
    setDraftBoard(
      Array.from({ length: view.gridSize * view.gridSize }, (_, idx) =>
        idx === centerIdx ? 0 : -1,
      ),
    );
    setIsFillMode(true);
    setWriteHistory([]);
    setSelectedIndex(null);
  }

  function handleUndoWrite() {
    const lastIdx = writeHistory.at(-1);
    if (lastIdx === undefined) return;
    const next = [...draftBoard];
    next[lastIdx] = -1;
    setDraftBoard(next);
    setWriteHistory((h) => h.slice(0, -1));
  }

  function handleAutoFillRest() {
    const used = new Set(draftBoard.filter((v) => v > 0));
    const missing: number[] = [];
    for (let n = 1; n <= view.maxNumber; n++) {
      if (!used.has(n)) missing.push(n);
    }
    for (let i = missing.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = missing[i] ?? 1;
      missing[i] = missing[j] ?? 1;
      missing[j] = tmp;
    }
    let mi = 0;
    const next = draftBoard.map((v, idx) =>
      idx === centerIdx ? 0 : v > 0 ? v : (missing[mi++] ?? 1),
    );
    setDraftBoard(next);
    setIsFillMode(false);
    setWriteHistory([]);
  }

  function handleLockSheet() {
    if (isValidBoard(draftBoard, view.gridSize, view.freeCenter)) {
      act({ type: "submit_board", board: draftBoard });
    } else {
      act({ type: "submit_board" });
    }
  }

  const isMyCallTurn =
    view.phase === "play" &&
    rules.callMode === "players" &&
    mySeat !== null &&
    view.turn === mySeat;

  function handlePlayCellClick(_idx: number, val: number) {
    if (!isMyCallTurn || val <= 0 || calledSet.has(val)) return;
    act({ type: "call", number: val });
  }

  function handleCallFromTracker(num: number) {
    if (!isMyCallTurn || calledSet.has(num)) return;
    act({ type: "call", number: num });
  }

  function sendBanter(id: BingoBanterId) {
    if (isSpectator || !rules.banter || now - lastBanterAt < BANTER_COOLDOWN_MS) return;
    setLastBanterAt(now);
    send({ t: "banter", line: id });
  }

  // Determine the displayed sheet (local draft during prep before ready; authoritative server board otherwise)
  const activeBoard =
    view.phase === "prep" && !myPlayer?.ready && draftBoard.length === view.gridSize * view.gridSize
      ? draftBoard
      : view.myBoard;

  // Double-strike stamp on my sheet if I hit 2+ lines on the latest call
  const iDoubleStruck = mySeat !== null && !!view.lastCall?.doubleStrikeSeats.includes(mySeat);
  const stampText = view.canShout ? "BINGO READY!" : iDoubleStruck ? "DOUBLE STRIKE!" : null;

  const readyCount = view.players.filter((p) => p.ready).length;
  const headerLetters = headerLettersFor(view.targetLines);
  const isSuddenDeath = view.suddenDeathSeats.length > 0;

  // Turn banner text
  const turnStatus =
    view.phase === "prep"
      ? myPlayer?.ready
        ? `Waiting for ${view.players.length - readyCount} more…`
        : "Arrange your hidden sheet"
      : view.phase === "shout"
        ? view.canShout
          ? "You have BINGO — Shout now!"
          : view.hasShouted
            ? "You shouted BINGO!"
            : "BINGO called — checking sheets…"
        : view.phase === "round_reveal"
          ? `Round ${view.round} finished — Show Papers!`
          : rules.callMode === "random_caller"
            ? isSuddenDeath
              ? "Sudden Death — Bell drawing…"
              : "School Bell calling numbers…"
            : isMyCallTurn
              ? isSuddenDeath
                ? "SUDDEN DEATH — Your call!"
                : "Your turn — Tap a number to call"
              : view.turn !== null
                ? `${seatName(snap.seats, view.turn)} is calling…`
                : "In play";

  const calledBoardGrid = (
    <div className="tile p-3.5">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-ink-2 uppercase">
          <Grid2x2 size={13} aria-hidden="true" />
          Called numbers ({view.called.length}/{view.maxNumber})
        </p>
        {isMyCallTurn ? (
          <span className="text-[11px] font-bold text-(--g)">Tap to call</span>
        ) : null}
      </div>
      <div
        className="grid gap-1"
        style={{
          gridTemplateColumns: `repeat(${view.maxNumber <= 16 ? 4 : view.maxNumber <= 25 ? 5 : view.maxNumber <= 36 ? 6 : 7}, minmax(0, 1fr))`,
        }}
      >
        {Array.from({ length: view.maxNumber }, (_, i) => i + 1).map((num) => {
          const called = calledSet.has(num);
          const isLast = view.lastCall?.number === num;
          const clickable = isMyCallTurn && !called;
          return (
            <button
              key={num}
              type="button"
              disabled={!clickable}
              onClick={() => clickable && handleCallFromTracker(num)}
              aria-label={`Number ${num}${called ? ", already called" : ""}`}
              className={`flex h-8 items-center justify-center rounded-[8px] border text-xs font-extrabold tabular-nums transition-colors disabled:cursor-default ${
                isLast
                  ? "border-(--g) bg-(--g) text-white shadow-sm"
                  : called
                    ? "border-transparent bg-surface-2 text-ink-3 line-through"
                    : clickable
                      ? "cursor-pointer border-line bg-surface text-ink hover:border-(--g) hover:bg-(--g-soft)"
                      : "border-line/70 bg-surface text-ink-2"
              }`}
            >
              {num}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="mx-auto flex w-full max-w-content flex-1 flex-col gap-3.5 px-3 py-3 sm:px-6 sm:py-5">
      {/* Top Status Bar + Pen Ink Picker */}
      <div className="tile flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={`flex size-8 shrink-0 items-center justify-center rounded-full text-white shadow-sm ${
              isSuddenDeath ? "bg-danger-strong" : "bg-(--g)"
            }`}
          >
            {isSuddenDeath ? (
              <Flame size={16} aria-hidden="true" />
            ) : rules.callMode === "random_caller" ? (
              <Bell size={16} aria-hidden="true" />
            ) : view.phase === "shout" ? (
              <Megaphone size={16} aria-hidden="true" />
            ) : (
              <Zap size={16} aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-ink">{turnStatus}</p>
            <p className="flex flex-wrap items-center gap-x-2 text-xs text-ink-2">
              {rules.matchMode !== "single" ? <span>Round {view.round}</span> : null}
              <span>
                {view.gridSize}×{view.gridSize} ·{" "}
                {view.targetLines === "full_house" ? "Full House" : `${view.effectiveTarget} lines`}
              </span>
              {rules.visibility === "blind" ? (
                <span className="inline-flex items-center gap-0.5 font-semibold text-ink">
                  <EyeOff size={11} aria-hidden="true" /> Blind
                </span>
              ) : null}
              {rules.reverseOnDouble && view.players.length > 2 ? (
                <span className="inline-flex items-center gap-0.5">
                  {view.direction === 1 ? (
                    <RotateCw size={11} aria-hidden="true" />
                  ) : (
                    <RotateCcw size={11} aria-hidden="true" />
                  )}
                  {view.direction === 1 ? "CW" : "CCW"}
                </span>
              ) : null}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Local Bic Biro ink switcher */}
          {!isSpectator ? (
            <div
              className="flex items-center gap-1 rounded-full border border-line bg-paper px-2 py-1"
              role="group"
              aria-label="Pen ink colour"
            >
              {BIRO_INKS.map((opt) => {
                const active = opt.id === inkId;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-label={opt.label}
                    aria-pressed={active}
                    onClick={() => onPickInk(opt.id)}
                    className={`size-5 rounded-full transition-transform ${active ? "scale-110 ring-2 ring-offset-1" : "opacity-65 hover:opacity-100"}`}
                    style={{
                      backgroundColor: opt.stroke,
                      boxShadow: active ? `0 0 0 2px ${opt.stroke}` : undefined,
                    }}
                  />
                );
              })}
            </div>
          ) : null}

          {secondsLeft !== null ? (
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-extrabold tabular-nums ${
                secondsLeft <= 5
                  ? "border-danger/45 bg-danger-soft text-danger-strong"
                  : "border-line bg-surface-2 text-ink"
              }`}
            >
              <Clock size={12} aria-hidden="true" /> {secondsLeft} s
            </span>
          ) : null}
        </div>
      </div>

      {/* Main Responsive Studio Desk: Sheet (left/primary) + Call Desk & Players (right/stacked) */}
      <div className="grid flex-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_330px]">
        {/* Primary Column */}
        <div className="min-w-0 space-y-3.5">
          {/* Multi-round "Show Papers!" Intermission */}
          {view.phase === "round_reveal" && view.lastRound ? (
            <div className="tile p-4 sm:p-5">
              <ShowPapers
                summary={view.lastRound}
                seats={snap.seats}
                you={snap.you}
                gridSize={view.gridSize}
                targetLines={view.targetLines}
                ink={ink}
                nextRoundSeconds={secondsLeft}
              />
            </div>
          ) : (
            <>
              {/* Pulsing SHOUT BINGO! CTA banner */}
              {view.canShout ? (
                <div className="bingo-stamp rounded-[18px] border-2 border-(--g) bg-(--g-soft) p-4 shadow-md">
                  <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
                    <div className="text-center sm:text-left">
                      <p className="font-display text-lg font-extrabold text-(--g)">
                        {view.targetLines === "full_house"
                          ? "Full House Complete!"
                          : `${view.myLines.length} Lines Complete!`}
                      </p>
                      <p className="text-xs font-semibold text-ink-2">
                        Tap now to shout BINGO! (auto-claims in {secondsLeft ?? 5} s)
                      </p>
                    </div>
                    <Button
                      size="lg"
                      className="w-full px-7 font-display text-base font-extrabold tracking-wide uppercase sm:w-auto"
                      onClick={() => act({ type: "shout_bingo" })}
                    >
                      <Megaphone size={18} aria-hidden="true" /> SHOUT BINGO!
                    </Button>
                  </div>
                </div>
              ) : view.hasShouted ? (
                <div className="tile flex items-center justify-center gap-2 border-(--g)/40 bg-(--g-soft)/75 px-4 py-3 text-sm font-bold text-(--g)">
                  <Check size={16} aria-hidden="true" /> You shouted BINGO! Auditing papers…
                </div>
              ) : null}

              {/* Last Call Strip (compact, visible on mobile & desktop) */}
              {view.phase !== "prep" ? (
                <div className="tile flex items-center justify-between gap-3 px-3.5 py-2.5 sm:px-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="flex size-11 shrink-0 items-center justify-center rounded-full border-2 font-display text-xl font-extrabold tabular-nums shadow-sm"
                      style={{
                        borderColor: view.lastCall ? ink.stroke : "var(--color-line)",
                        backgroundColor: view.lastCall ? ink.soft : "var(--color-surface-2)",
                        color: view.lastCall ? ink.stroke : "var(--color-ink-3)",
                      }}
                    >
                      {view.lastCall ? view.lastCall.number : "–"}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink">
                        {view.lastCall
                          ? view.lastCall.by !== null
                            ? `${seatName(snap.seats, view.lastCall.by)} called ${view.lastCall.number}`
                            : `School Bell drew ${view.lastCall.number}`
                          : "Waiting for the first call"}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-ink-2">
                        {view.called.length > 1 ? (
                          <>
                            <span>Recent:</span>
                            {view.called
                              .slice(-6, -1)
                              .reverse()
                              .map((n) => (
                                <span
                                  key={n}
                                  className="rounded bg-surface-2 px-1.5 py-px font-bold text-ink tabular-nums"
                                >
                                  {n}
                                </span>
                              ))}
                          </>
                        ) : (
                          <span>
                            {view.called.length} of {view.maxNumber} called
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCallsOpenMobile((v) => !v)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-control border border-line bg-surface px-2.5 py-1.5 text-xs font-bold text-ink hover:bg-surface-2 lg:hidden"
                    aria-expanded={callsOpenMobile}
                  >
                    <Grid2x2 size={13} aria-hidden="true" />
                    {callsOpenMobile ? "Hide" : `${view.called.length}/${view.maxNumber}`}
                  </button>
                </div>
              ) : null}

              {/* Mobile expandable Called Numbers sheet */}
              {callsOpenMobile && view.phase !== "prep" ? (
                <div className="lg:hidden">{calledBoardGrid}</div>
              ) : null}

              {/* Player's Own Exercise-Book Sheet (OR Spectator Call Board) */}
              {activeBoard ? (
                <div className="mx-auto w-full max-w-[460px]">
                  <PaperSheet
                    gridSize={view.gridSize}
                    board={activeBoard}
                    calledSet={calledSet}
                    completedLines={view.myLines}
                    targetLines={view.targetLines}
                    ink={ink}
                    lastCalledNumber={view.lastCall?.number ?? null}
                    oneAwaySet={view.phase === "play" ? oneAwaySet : undefined}
                    interactive={(view.phase === "prep" && !myPlayer?.ready) || isMyCallTurn}
                    selectedIndex={view.phase === "prep" ? selectedIndex : null}
                    onCellClick={view.phase === "prep" ? handlePrepCellClick : handlePlayCellClick}
                    stamp={stampText}
                  />
                </div>
              ) : (
                /* Spectator view: never leaks any player's sheet during active play */
                <div className="space-y-3">
                  <div className="tile flex items-center gap-2.5 px-4 py-3 text-sm text-ink-2">
                    <Eye size={16} className="shrink-0 text-(--g)" aria-hidden="true" />
                    <span>
                      Watching live — players&apos; paper sheets stay secret until someone shouts{" "}
                      <strong className="text-ink">BINGO!</strong>
                    </span>
                  </div>
                  {calledBoardGrid}
                </div>
              )}

              {/* Prep Toolbar (only during prep phase for seated players) */}
              {view.phase === "prep" && !isSpectator ? (
                <div className="mx-auto w-full max-w-[460px]">
                  <PrepPanel
                    maxNumber={view.maxNumber}
                    isFillMode={isFillMode}
                    nextWriteNumber={nextWriteNumber}
                    filledCount={filledCount}
                    selectedIndex={selectedIndex}
                    locked={!!myPlayer?.ready}
                    readyCount={readyCount}
                    totalPlayers={view.players.length}
                    secondsLeft={secondsLeft}
                    onShuffle={handleShuffle}
                    onStartBlank={handleStartBlank}
                    onAutoFillRest={handleAutoFillRest}
                    onUndoWrite={handleUndoWrite}
                    onLock={handleLockSheet}
                  />
                </div>
              ) : null}

              {/* Schoolyard Banter Quick-Tap Bar */}
              {!isSpectator && rules.banter && view.phase !== "prep" ? (
                <div className="mx-auto w-full max-w-[460px]">
                  <div
                    className="flex gap-1.5 overflow-x-auto pb-1"
                    role="group"
                    aria-label="Schoolyard callouts"
                  >
                    {BINGO_BANTER.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        disabled={now - lastBanterAt < BANTER_COOLDOWN_MS}
                        onClick={() => sendBanter(b.id)}
                        className="shrink-0 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-bold text-ink-2 transition-colors hover:border-(--g) hover:text-(--g) disabled:opacity-50"
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>

        {/* Right Studio Sidebar (Players Progress + Desktop Called Board) */}
        <aside className="min-w-0 space-y-3.5">
          {/* Players Progress Strip */}
          <div className="tile overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-3.5 py-2.5">
              <p className="text-xs font-bold tracking-wide text-ink-2 uppercase">
                Players ({view.players.length})
              </p>
              {rules.visibility === "blind" ? (
                <span className="text-[11px] font-semibold text-ink-2">Sheets hidden</span>
              ) : (
                <span className="text-[11px] font-semibold text-ink-2">Live lines</span>
              )}
            </div>
            <ul className="divide-y divide-line">
              {view.players.map((p) => {
                const isTurn = view.phase === "play" && view.turn === p.seat;
                const isMe = p.seat === mySeat;
                const bubble = banterBySeat.get(p.seat);
                const nearBingo =
                  p.lineCount !== null &&
                  view.targetLines !== "full_house" &&
                  p.lineCount === view.effectiveTarget - 1;

                return (
                  <li
                    key={p.seat}
                    className={`relative px-3.5 py-2.5 transition-colors ${
                      isTurn ? "bg-(--g-soft)/75" : isMe ? "bg-paper/70" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 text-sm font-bold text-ink">
                          <span className="truncate">
                            {seatName(snap.seats, p.seat)}
                            {isMe ? " (You)" : ""}
                          </span>
                          {isTurn ? (
                            <span className="shrink-0 rounded-full bg-(--g) px-1.5 py-px text-[10px] font-extrabold text-white">
                              CALL
                            </span>
                          ) : null}
                          {p.inSuddenDeath ? (
                            <span className="shrink-0 rounded-full bg-danger-strong px-1.5 py-px text-[10px] font-extrabold text-white">
                              SD
                            </span>
                          ) : null}
                          {nearBingo ? (
                            <span className="shrink-0 rounded-full bg-accent-soft px-1.5 py-px text-[10px] font-extrabold text-ink">
                              1 left!
                            </span>
                          ) : null}
                        </p>

                        {/* Multi-round score badge */}
                        {rules.matchMode === "spell_bingo" ? (
                          <p className="mt-0.5 flex items-center gap-0.5 text-[10px] font-extrabold">
                            {MATCH_SERIES_LETTERS.map((ch, li) => (
                              <span
                                key={ch}
                                className={li < p.roundWins ? "text-(--g)" : "text-ink-3"}
                              >
                                {ch}
                              </span>
                            ))}
                          </p>
                        ) : rules.matchMode !== "single" ? (
                          <p className="text-[11px] font-semibold text-ink-2">
                            {p.roundWins} {p.roundWins === 1 ? "round win" : "round wins"}
                          </p>
                        ) : null}
                      </div>

                      {/* Right progress pips */}
                      <div className="shrink-0">
                        {view.phase === "prep" ? (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              p.ready
                                ? "bg-brand-soft text-brand-strong"
                                : "bg-surface-2 text-ink-2"
                            }`}
                          >
                            {p.ready ? (
                              <>
                                <Check size={11} aria-hidden="true" /> Ready
                              </>
                            ) : (
                              "Writing…"
                            )}
                          </span>
                        ) : p.lineCount === null ? (
                          <span className="font-display text-xs font-extrabold tracking-widest text-ink-3">
                            ? ? ? ? ?
                          </span>
                        ) : view.targetLines === "full_house" ? (
                          <span className="text-xs font-extrabold text-(--g) tabular-nums">
                            {p.markedCount ?? 0}/{view.gridSize * view.gridSize}
                          </span>
                        ) : (
                          <span className="inline-flex gap-0.5 font-display text-[11px] font-extrabold">
                            {headerLetters.map((ch, idx) => {
                              const lit = idx < (p.lineCount ?? 0);
                              return (
                                <span
                                  key={`${ch}-${idx}`}
                                  className={`grid size-5 place-items-center rounded border ${
                                    lit
                                      ? "border-(--g) bg-(--g) text-white"
                                      : "border-line bg-surface text-ink-3"
                                  }`}
                                >
                                  {ch}
                                </span>
                              );
                            })}
                          </span>
                        )}
                      </div>
                    </div>

                    {bubble ? (
                      <p
                        role="status"
                        className="bingo-stamp mt-1.5 inline-block rounded-full border border-(--g)/35 bg-surface px-2.5 py-0.5 text-xs font-bold text-ink shadow-sm"
                      >
                        &ldquo;{bubble}&rdquo;
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Permanent Called Numbers Tracker on desktop */}
          {!isSpectator && view.phase !== "prep" ? (
            <div className="hidden lg:block">{calledBoardGrid}</div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

/** Responsive 1-to-25 Paper Bingo studio table (2–8 players). */
export default function BingoTable({ snap, send }: Props) {
  const view = snap.view as BingoView | null;
  const rules: BingoRules = { ...bingoNaija, ...(snap.room.rules as Partial<BingoRules>) };
  const [inkId, setInkId] = useState<BiroInkId>(() => readStoredInk());

  const handlePickInk = useCallback((id: BiroInkId) => {
    setInkId(id);
    writeStoredInk(id);
  }, []);

  if (!view) return null;

  if (view.phase === "ended" || snap.room.phase === "ended") {
    return (
      <ResultSheet
        snap={snap}
        view={view}
        rules={rules}
        ink={getInk(inkId)}
        onRematch={() => send({ t: "rematch" })}
      />
    );
  }

  return (
    <BingoRoundDesk
      key={`${view.round}-${rules.gridSize}-${rules.prepMode}`}
      snap={snap}
      view={view}
      rules={rules}
      send={send}
      inkId={inkId}
      onPickInk={handlePickInk}
    />
  );
}
