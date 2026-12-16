"use client";

import {
  basePointsFor,
  type SabiAction,
  type SabiLifeline,
  type SabiRules,
  type SabiView,
} from "@gamehub/engine/sabi";
import type { ClientRoomMsg } from "@gamehub/protocol";
import { nicheInfo } from "@gamehub/sabi-data/niches";
import { Button } from "@gamehub/ui/forms/button";
import {
  Check,
  Clock,
  EyeOff,
  Flag,
  Flame,
  HelpCircle,
  Layers,
  Lightbulb,
  Send,
  ShieldAlert,
  SkipForward,
  Sparkles,
  Split,
  Swords,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRoom, type Snapshot } from "@/lib/room/store";
import { seatName } from "../rps/names";
import { sfx } from "../sounds";
import { useNow } from "../use-now";
import { FlagReportDialog } from "./flag-report-dialog";
import { FlagSvg } from "./flag-svg";
import { SabiPlayersStrip } from "./players-strip";
import { SabiResult } from "./result-sheet";

type Props = { snap: Snapshot; send: (m: ClientRoomMsg) => void };

const MODE_LABEL: Record<SabiRules["mode"], string> = {
  hot_seat: "Hot Seat",
  blitz: "Blitz",
  elimination: "Elimination",
  chain: "Chain",
};

const DIFF_META: Record<1 | 2 | 3, { label: string; tone: string }> = {
  1: { label: "Easy", tone: "bg-brand-soft text-brand-strong" },
  2: { label: "Medium", tone: "bg-accent-soft text-ink" },
  3: { label: "Hard", tone: "bg-danger-soft text-danger-strong" },
};

const KIND_LABEL: Record<string, string> = {
  tf: "True / False",
  number: "Estimate",
  flag: "Flag",
  riddle: "Riddle",
  chain: "Pass the Mic",
};

const CHOICE_LETTER = ["A", "B", "C", "D"] as const;

export default function SabiTable({ snap, send }: Props) {
  const offset = useRoom((s) => s.offset);
  const pending = useRoom((s) => s.pending);
  const connection = useRoom((s) => s.connection);
  const soundOn = useRoom((s) => s.soundOn);

  const view = snap.view as SabiView;
  const rules = snap.room.rules as SabiRules;
  const me = snap.you === "spectator" ? null : snap.you;
  const ended = snap.room.phase === "ended" || view.phase === "ended" || !!view.places;

  const now = useNow(!ended && view.phaseEndsAt !== null, 100) + offset;
  const ready = connection === "open" && pending === null;

  const [answerDraft, setAnswerDraft] = useState<{ key: string; text: string }>({
    key: "",
    text: "",
  });
  const [wagerState, setWagerState] = useState<{ key: string; val: number } | null>(null);
  const [flagOpen, setFlagOpen] = useState(false);

  // Per-question fair-play flags (reset every time question changes).
  const leftTabRef = useRef(false);
  const pastedRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const cur = view.current;
  const curId = cur?.id ?? null;
  const curAsChoice = cur?.asChoice ?? false;
  const curHotSeat = cur?.hotSeat ?? null;
  const turnKey = `${curId ?? ""}-${view.phase}-${curHotSeat ?? ""}`;
  const answerText = answerDraft.key === turnKey ? answerDraft.text : "";
  const setAnswerText = (text: string) => setAnswerDraft({ key: turnKey, text });

  const isEliminated = me !== null && view.eliminated.includes(me);
  const canPickCategory =
    me !== null && !isEliminated && view.phase === "pick_category" && view.pickSeat === me;
  const canWager = me !== null && !isEliminated && view.phase === "wager" && !view.wagerLocked[me];
  const canAnswer =
    me !== null &&
    !isEliminated &&
    !ended &&
    cur !== null &&
    ((view.phase === "question" &&
      ((cur.hotSeat !== null && cur.hotSeat === me) ||
        (cur.hotSeat === null && !cur.done.includes(me)))) ||
      (view.phase === "steal" && cur.missedSeat !== me && !cur.done.includes(me)));

  const act = useCallback(
    (action: SabiAction) => {
      const id = crypto.randomUUID();
      useRoom.setState({ pending: { id, action } });
      send({ t: "act", id, v: snap.v, a: action });
    },
    [send, snap.v],
  );

  // Reset fair-play markers whenever question/phase rotates.
  const myScore = me !== null ? (view.scores[me] ?? 0) : 0;
  const maxWager = Math.floor(Math.max(0, myScore) * 0.5);
  const wagerKey = `${view.phase}-${view.questionNum}`;
  const wagerDraft =
    wagerState && wagerState.key === wagerKey
      ? Math.min(wagerState.val, maxWager)
      : Math.floor(maxWager / 2);
  const setWagerDraft = (val: number) => setWagerState({ key: wagerKey, val });

  useEffect(() => {
    leftTabRef.current = false;
    pastedRef.current = false;
  }, [turnKey]);

  // Autofocus answer input when it becomes your typed turn (desktop & mobile friendly).
  useEffect(() => {
    if (canAnswer && !curAsChoice) {
      inputRef.current?.focus();
    }
  }, [canAnswer, curId, curAsChoice, curHotSeat]);

  // Fair-play visibility tracker: marks leftTab; in strictExam mode auto-forfeits turn.
  useEffect(() => {
    if (!canAnswer || view.phase !== "question") return;
    const onVis = () => {
      if (document.hidden) {
        leftTabRef.current = true;
        if (rules.strictExam && ready) {
          act({ type: "tab_forfeit" });
        }
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [canAnswer, view.phase, rules.strictExam, ready, act]);

  // Keyboard shortcuts 1–4 for multiple-choice speed!
  useEffect(() => {
    if (!canAnswer || !cur?.asChoice || !ready) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const idx = ["1", "2", "3", "4"].indexOf(e.key);
      if (idx >= 0 && idx < cur.choices.length && !cur.eliminatedChoices.includes(idx)) {
        e.preventDefault();
        act({
          type: "submit",
          choice: idx,
          leftTab: leftTabRef.current || undefined,
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canAnswer, cur, ready, act]);

  // Timer math.
  const totalMs =
    view.phaseEndsAt !== null ? Math.max(1000, view.phaseEndsAt - view.phaseStartedAt) : 1;
  const remainingMs = view.phaseEndsAt !== null ? Math.max(0, view.phaseEndsAt - now) : 0;
  const pct =
    view.phaseEndsAt !== null ? Math.max(0, Math.min(100, (remainingMs / totalMs) * 100)) : 0;
  const secsLeft = Math.ceil(remainingMs / 1000);

  // WebAudio studio cues.
  const prevPhaseRef = useRef(view.phase);
  const prevRevealIdRef = useRef<string | null>(null);
  const prevGuessLenRef = useRef(0);
  const prevChainCountRef = useRef(0);
  const prevTickSecRef = useRef<number | null>(null);

  useEffect(() => {
    if (!soundOn) return;
    if (view.phase === "steal" && prevPhaseRef.current !== "steal") {
      sfx.quizSteal();
    }
    if (
      ended &&
      prevPhaseRef.current !== "ended" &&
      me !== null &&
      view.places?.[0]?.includes(me)
    ) {
      sfx.win();
    }
    prevPhaseRef.current = view.phase;
  }, [view.phase, ended, me, view.places, soundOn]);

  useEffect(() => {
    if (!soundOn || !view.reveal) return;
    const revKey = `${view.reveal.questionId}-${view.questionNum}`;
    if (prevRevealIdRef.current === revKey) return;
    prevRevealIdRef.current = revKey;
    const mine = me !== null ? view.reveal.outcomes.find((o) => o.seat === me) : null;
    if (mine) {
      if (mine.correct) {
        if ((view.streaks[me as number] ?? 0) >= 3) sfx.quizStreak();
        else sfx.quizCorrect();
      } else {
        sfx.quizWrong();
      }
    } else if (view.reveal.outcomes.some((o) => o.correct)) {
      sfx.pop();
    }
  }, [view.reveal, view.questionNum, view.streaks, me, soundOn]);

  useEffect(() => {
    if (!soundOn || !cur) {
      prevGuessLenRef.current = 0;
      prevChainCountRef.current = 0;
      return;
    }
    if (cur.chainPassCount > prevChainCountRef.current) {
      sfx.quizCorrect();
    } else if (cur.guesses.length > prevGuessLenRef.current) {
      const latest = cur.guesses.at(-1);
      if (latest && latest.seat === me) {
        if (latest.status === "close" || latest.status === "duplicate") sfx.quizClose();
        else if (latest.status === "wrong") sfx.quizWrong();
      }
    }
    prevGuessLenRef.current = cur.guesses.length;
    prevChainCountRef.current = cur.chainPassCount;
  }, [cur, me, soundOn]);

  useEffect(() => {
    if (!soundOn || !canAnswer || view.phaseEndsAt === null) {
      prevTickSecRef.current = null;
      return;
    }
    if (secsLeft > 0 && secsLeft <= 4 && secsLeft !== prevTickSecRef.current) {
      prevTickSecRef.current = secsLeft;
      sfx.tick();
    }
  }, [soundOn, canAnswer, view.phaseEndsAt, secsLeft]);

  function submitTyped(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = answerText.trim();
    if (!trimmed || !canAnswer || !ready) return;
    act({
      type: "submit",
      text: trimmed,
      leftTab: leftTabRef.current || undefined,
      pasted: pastedRef.current || undefined,
    });
    setAnswerText("");
  }

  function submitChoice(idx: number) {
    if (!canAnswer || !ready) return;
    act({
      type: "submit",
      choice: idx,
      leftTab: leftTabRef.current || undefined,
    });
  }

  function triggerLifeline(kind: SabiLifeline) {
    if (!canAnswer || !ready) return;
    act({ type: "lifeline", kind });
  }

  const myBag = me !== null ? view.lifelines[me] : null;
  const showLifelines =
    canAnswer &&
    view.phase === "question" &&
    rules.lifelines &&
    cur !== null &&
    cur.hotSeat === me &&
    cur.kind !== "chain" &&
    myBag !== null;

  // Latest nudge directed at `me` on the current question.
  const myLastGuess =
    me !== null && cur
      ? [...cur.guesses].reverse().find((g) => g.seat === me && g.status !== "correct")
      : null;

  const progressLabel = cur?.isFinalWager
    ? "Final Wager"
    : cur?.kind === "chain" && rules.mode === "hot_seat"
      ? "Bonus Chain"
      : view.totalMain > 0
        ? `Q ${Math.min(view.questionNum + (view.phase === "reveal" ? 0 : 1), view.totalMain)} / ${view.totalMain}`
        : `Round ${view.roundNum + 1}`;

  const timerTone = secsLeft <= 4 ? "bg-danger" : secsLeft <= 7 ? "bg-accent" : "bg-(--g)";

  const activeCount = view.players - view.eliminated.length;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-3 px-3 py-3 sm:px-5 sm:py-4">
      {/* Studio HUD: mode, question progress & live countdown bar */}
      <div className="rounded-[18px] border border-line bg-surface px-3.5 py-2.5 shadow-sm">
        <div className="flex items-center justify-between gap-2 text-xs font-bold">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-(--g) px-2.5 py-0.5 text-[11px] tracking-wide text-white uppercase">
              {MODE_LABEL[rules.mode]}
            </span>
            <span className="text-ink">{progressLabel}</span>
            {rules.strictExam ? (
              <span className="hidden items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-semibold text-ink-2 sm:inline-flex">
                <EyeOff size={11} aria-hidden="true" /> Exam
              </span>
            ) : null}
          </div>

          {view.phaseEndsAt !== null && !ended ? (
            <span
              className={`inline-flex items-center gap-1 font-display text-sm font-extrabold tabular-nums ${
                secsLeft <= 4 ? "text-danger-strong" : secsLeft <= 7 ? "text-ink" : "text-(--g)"
              }`}
              aria-live="off"
            >
              <Clock size={14} aria-hidden="true" />
              {secsLeft}s
            </span>
          ) : view.phase === "reveal" ? (
            <span className="text-xs font-semibold text-ink-2">Next question up…</span>
          ) : null}
        </div>

        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
          <div
            className={`h-full rounded-full transition-[width,background-color] duration-150 ${
              view.phaseEndsAt !== null ? timerTone : "bg-(--g)/35"
            }`}
            style={{ width: view.phaseEndsAt !== null ? `${pct}%` : "100%" }}
          />
        </div>
      </div>

      {/* Live 2–8 Player Scoreboard Strip */}
      <SabiPlayersStrip view={view} rules={rules} seats={snap.seats} me={me} />

      {/* Center Editorial Studio Stage */}
      <div className="flex flex-1 flex-col justify-center gap-3">
        {/* ── PHASE 1: Category Pick / Sabotage ── */}
        {view.phase === "pick_category" ? (
          <section className="sabi-card-in rounded-[22px] border border-line bg-surface p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-(--g) uppercase">
              <Swords size={15} aria-hidden="true" />
              {rules.categoryPick === "sabotage" ? "Category Sabotage" : "Category Pick"}
            </div>
            <h2 className="mt-1.5 font-display text-xl font-extrabold text-ink sm:text-2xl">
              {canPickCategory
                ? rules.categoryPick === "sabotage" && view.pickTarget !== null
                  ? `Pick a tricky topic for ${seatName(snap.seats, view.pickTarget)}`
                  : "Pick your category"
                : `${seatName(snap.seats, view.pickSeat)} is choosing the next topic…`}
            </h2>
            <p className="mt-1 text-sm text-ink-2">
              {canPickCategory
                ? "Tap one of the three topics before the clock runs out."
                : "Get ready — the next question launches immediately."}
            </p>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
              {view.pickOptions.map((nicheId) => {
                const info = nicheInfo(nicheId);
                return (
                  <button
                    key={nicheId}
                    type="button"
                    disabled={!canPickCategory || !ready}
                    onClick={() => act({ type: "pick_category", niche: nicheId })}
                    className={`flex min-h-[76px] flex-col items-start justify-between rounded-[16px] border p-3.5 text-left transition-all ${
                      canPickCategory
                        ? "border-line-edge bg-surface hover:border-(--g) hover:bg-(--g-soft)/65 active:scale-[0.98]"
                        : "border-line bg-surface-2/60 opacity-75"
                    }`}
                  >
                    <span className="rounded-full bg-(--g-soft) px-2 py-0.5 text-[10px] font-bold tracking-wide text-(--g) uppercase">
                      {info.cluster}
                    </span>
                    <span className="mt-2 font-display text-base leading-tight font-bold text-ink">
                      {info.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* ── PHASE 2: Secret Final Wager ── */}
        {view.phase === "wager" ? (
          <section className="sabi-card-in rounded-[22px] border border-line bg-surface p-5 shadow-sm sm:p-6">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent-soft px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-ink uppercase">
              <Sparkles size={12} aria-hidden="true" /> Final Wager Showdown
            </div>
            <h2 className="mt-2 font-display text-xl font-extrabold text-ink sm:text-2xl">
              Risk up to 50% of your points
            </h2>
            <p className="mt-1 text-sm text-ink-2">
              Everyone answers the same hard final question. Right adds your wager; wrong subtracts
              it.
            </p>

            {canWager ? (
              <div className="mt-5 space-y-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-semibold text-ink-2">Your secret wager</span>
                  <span className="font-display text-2xl font-extrabold text-(--g) tabular-nums">
                    {wagerDraft.toLocaleString()} pts
                  </span>
                </div>

                <input
                  type="range"
                  min={0}
                  max={maxWager}
                  step={Math.max(10, Math.floor(maxWager / 20) || 10)}
                  value={wagerDraft}
                  onChange={(e) => setWagerDraft(Number(e.target.value))}
                  aria-label="Wager amount"
                  className="h-2 w-full cursor-pointer accent-(--g)"
                />

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: "Safe (0)", val: 0 },
                    { label: `Half (${Math.floor(maxWager / 2)})`, val: Math.floor(maxWager / 2) },
                    { label: `Max (${maxWager})`, val: maxWager },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setWagerDraft(opt.val)}
                      className={`h-10 rounded-control border text-xs font-bold transition-colors ${
                        wagerDraft === opt.val
                          ? "border-(--g) bg-(--g-soft) text-(--g)"
                          : "border-line bg-surface text-ink hover:border-line-edge"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <Button
                  block
                  disabled={!ready}
                  onClick={() => act({ type: "set_wager", amount: wagerDraft })}
                >
                  Lock wager ({wagerDraft.toLocaleString()} pts)
                </Button>
              </div>
            ) : (
              <div className="mt-5 rounded-control border border-line bg-surface-2 px-4 py-3 text-sm font-semibold text-ink">
                {me !== null && view.myWager !== null
                  ? `Wager locked at ${view.myWager.toLocaleString()} pts — waiting for everyone else…`
                  : "Waiting for players to lock in their secret wagers…"}
              </div>
            )}
          </section>
        ) : null}

        {/* ── PHASE 3: Active Question / Rebound Steal ── */}
        {(view.phase === "question" || view.phase === "steal") && cur ? (
          <section className="sabi-card-in flex flex-col gap-3">
            {/* Rebound Steal Alert */}
            {view.phase === "steal" ? (
              <div className="sabi-steal-pulse flex items-center justify-between gap-2 rounded-[16px] border border-accent/55 bg-accent-soft px-4 py-2.5 text-ink shadow-sm">
                <div className="flex items-center gap-2 text-sm font-bold">
                  <Zap size={16} className="shrink-0 text-accent" aria-hidden="true" />
                  {cur.missedSeat === me
                    ? "You missed — rivals have 6s to steal!"
                    : `REBOUND STEAL! ${seatName(snap.seats, cur.missedSeat)} missed — first right answer steals 60% pts!`}
                </div>
              </div>
            ) : null}

            {/* Editorial Question Stage Card */}
            <div className="rounded-[22px] border border-line bg-surface p-5 shadow-sm sm:p-6">
              {/* Top Metadata Pills */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-(--g-soft) px-2.5 py-1 text-[11px] font-bold text-(--g)">
                    {nicheInfo(cur.niche).name}
                  </span>
                  {cur.isFinalWager ? (
                    <span className="rounded-full border border-accent/40 bg-accent-soft px-2.5 py-1 text-[11px] font-bold text-ink">
                      Final Wager
                    </span>
                  ) : KIND_LABEL[cur.kind] ? (
                    <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-bold text-ink-2">
                      {KIND_LABEL[cur.kind]}
                    </span>
                  ) : null}
                </div>

                <div className="flex items-center gap-1.5">
                  {cur.doubled ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-extrabold text-ink">
                      <Flame size={11} aria-hidden="true" /> 2× BET
                    </span>
                  ) : null}
                  {cur.usedFourChoices ? (
                    <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-bold text-ink-2">
                      50% pts
                    </span>
                  ) : cur.hintMask ? (
                    <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-bold text-ink-2">
                      75% pts
                    </span>
                  ) : null}
                  {cur.kind !== "chain" && !cur.isFinalWager ? (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${DIFF_META[cur.difficulty].tone}`}
                    >
                      {DIFF_META[cur.difficulty].label} · {basePointsFor(cur.difficulty)}
                    </span>
                  ) : null}
                </div>
              </div>

              {/* Who's in the hot seat callout */}
              {view.phase === "question" && cur.hotSeat !== null ? (
                <p className="mt-3 text-xs font-bold tracking-wide text-(--g) uppercase">
                  {cur.hotSeat === me
                    ? cur.kind === "chain"
                      ? "Your mic — name one that hasn't been said"
                      : "You're in the hot seat"
                    : `${seatName(snap.seats, cur.hotSeat)} is in the hot seat`}
                </p>
              ) : view.phase === "question" ? (
                <p className="mt-3 text-xs font-bold tracking-wide text-(--g) uppercase">
                  All-play race · {cur.done.length}/{activeCount} locked in
                </p>
              ) : null}

              {/* Pure SVG Flag Visual */}
              {cur.flagCode ? (
                <div className="mt-4 flex justify-center">
                  <FlagSvg code={cur.flagCode} />
                </div>
              ) : null}

              {/* Question Prompt */}
              <h2 className="mt-3 font-display text-xl leading-snug font-extrabold text-ink sm:text-2xl">
                {cur.prompt}
              </h2>

              {/* Hint Letter Blanks */}
              {cur.hintMask ? (
                <div className="mt-4 rounded-[14px] border border-(--g)/20 bg-(--g-soft)/65 px-4 py-2.5">
                  <p className="text-[10px] font-bold tracking-wider text-(--g) uppercase">Hint</p>
                  <p className="mt-0.5 font-mono text-lg font-extrabold tracking-[0.2em] text-ink">
                    {cur.hintMask}
                  </p>
                </div>
              ) : null}

              {/* Chain Used-Answers Tray */}
              {cur.kind === "chain" ? (
                <div className="mt-4 rounded-[14px] border border-line bg-surface-2/70 p-3">
                  <div className="flex items-center justify-between text-[11px] font-bold text-ink-2">
                    <span>Already named (no repeats)</span>
                    <span className="tabular-nums">{cur.chainUsed.length} named</span>
                  </div>
                  {cur.chainUsed.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {cur.chainUsed.map((ans) => (
                        <span
                          key={ans}
                          className="rounded-full border border-brand/25 bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand-strong"
                        >
                          {ans}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1 text-xs text-ink-2">Be the first to start the chain.</p>
                  )}
                </div>
              ) : null}

              {/* Live Guess Comedy Ticker */}
              {cur.guesses.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-1.5" aria-live="polite">
                  {cur.guesses.slice(-4).map((g, idx) => (
                    <span
                      key={`${g.at}-${idx}`}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                        g.status === "correct"
                          ? "bg-brand-soft text-brand-strong"
                          : g.status === "close" || g.status === "duplicate"
                            ? "border border-accent/40 bg-accent-soft text-ink"
                            : "bg-surface-2 text-ink-2"
                      }`}
                    >
                      <span className="font-bold">
                        {g.seat === me ? "You" : seatName(snap.seats, g.seat).replace(/^@/, "")}:
                      </span>
                      {g.status === "close"
                        ? g.hint === "specific"
                          ? "Close! Be more specific"
                          : "Close! Check spelling"
                        : g.status === "duplicate"
                          ? `${g.text} (already said!)`
                          : g.text}
                    </span>
                  ))}
                </div>
              ) : null}

              {/* Spectator / Waiting Footer inside Stage Card */}
              {!canAnswer ? (
                <div className="mt-4 rounded-control border border-line bg-surface-2/80 px-3.5 py-2.5 text-xs font-semibold text-ink-2">
                  {isEliminated
                    ? "You're eliminated — watching the rest of the table."
                    : me === null
                      ? "Spectating live."
                      : cur.done.includes(me)
                        ? "Answer locked in — waiting for the rest of the room."
                        : rules.mode === "hot_seat" &&
                            rules.reboundSteal &&
                            view.phase === "question"
                          ? `Watching ${seatName(snap.seats, cur.hotSeat)} — stay ready for a Rebound Steal!`
                          : `Waiting for ${seatName(snap.seats, cur.hotSeat)}…`}
                </div>
              ) : null}
            </div>

            {/* ── THUMB-ZONE ACTION DOCK (Interactive Controls) ── */}
            {canAnswer ? (
              <div className="space-y-2.5 rounded-[20px] border border-line bg-surface p-3.5 shadow-sm sm:p-4">
                {/* Active Lifeline Bar (Hot Seat / Elimination own turn) */}
                {showLifelines && myBag ? (
                  <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {!cur.asChoice ? (
                      <LifelineChip
                        icon={<Layers size={13} aria-hidden="true" />}
                        label="4 Choices"
                        tag="50%"
                        left={myBag.four_choices}
                        disabled={!ready || myBag.four_choices <= 0}
                        onClick={() => triggerLifeline("four_choices")}
                      />
                    ) : null}
                    {!cur.asChoice ? (
                      <LifelineChip
                        icon={<Lightbulb size={13} aria-hidden="true" />}
                        label="Hint"
                        tag="75%"
                        left={myBag.hint}
                        disabled={!ready || myBag.hint <= 0 || !!cur.hintMask}
                        onClick={() => triggerLifeline("hint")}
                      />
                    ) : null}
                    {cur.asChoice && cur.choices.length >= 4 ? (
                      <LifelineChip
                        icon={<Split size={13} aria-hidden="true" />}
                        label="50/50"
                        left={myBag.fifty_fifty}
                        disabled={
                          !ready || myBag.fifty_fifty <= 0 || cur.eliminatedChoices.length > 0
                        }
                        onClick={() => triggerLifeline("fifty_fifty")}
                      />
                    ) : null}
                    <LifelineChip
                      icon={<Clock size={13} aria-hidden="true" />}
                      label="+10s"
                      left={myBag.extra_time}
                      disabled={!ready || myBag.extra_time <= 0 || cur.extraTimeUsed}
                      onClick={() => triggerLifeline("extra_time")}
                    />
                    {!cur.isFinalWager ? (
                      <LifelineChip
                        icon={<Flame size={13} aria-hidden="true" />}
                        label="2× Bet"
                        left={myBag.double_down}
                        disabled={
                          !ready || myBag.double_down <= 0 || cur.doubled || cur.guesses.length > 0
                        }
                        onClick={() => triggerLifeline("double_down")}
                      />
                    ) : null}
                    {!cur.isFinalWager ? (
                      <LifelineChip
                        icon={<SkipForward size={13} aria-hidden="true" />}
                        label="Skip"
                        left={myBag.skip}
                        disabled={!ready || myBag.skip <= 0}
                        onClick={() => triggerLifeline("skip")}
                      />
                    ) : null}
                  </div>
                ) : null}

                {/* Live Autocorrect Nudge right above input */}
                {myLastGuess &&
                (myLastGuess.status === "close" || myLastGuess.status === "duplicate") ? (
                  <p className="flex items-center gap-1.5 rounded-control border border-accent/45 bg-accent-soft px-3 py-1.5 text-xs font-bold text-ink">
                    <HelpCircle size={14} className="shrink-0 text-accent" aria-hidden="true" />
                    {myLastGuess.status === "duplicate"
                      ? `"${myLastGuess.text}" was already named — try another!`
                      : myLastGuess.hint === "specific"
                        ? "Close! Be a bit more specific."
                        : "Close! Check your spelling and try again."}
                  </p>
                ) : null}

                {cur.asChoice ? (
                  <div className="space-y-2.5">
                    <div
                      className={`grid gap-2 ${cur.choices.length === 2 ? "grid-cols-2" : "grid-cols-1 sm:grid-cols-2"}`}
                    >
                      {cur.choices.map((choice, idx) => {
                        const eliminated = cur.eliminatedChoices.includes(idx);
                        return (
                          <button
                            key={choice}
                            type="button"
                            disabled={!ready || eliminated}
                            onClick={() => submitChoice(idx)}
                            className={`flex min-h-[52px] items-center gap-3 rounded-[14px] border px-3.5 py-2.5 text-left text-sm font-bold transition-all ${
                              eliminated
                                ? "border-line bg-surface-2/50 text-ink-2/50 line-through opacity-45"
                                : "border-line-edge bg-surface text-ink hover:border-(--g) hover:bg-(--g-soft)/70 active:scale-[0.98]"
                            }`}
                          >
                            <span className="grid size-7 shrink-0 place-items-center rounded-[9px] bg-(--g-soft) font-display text-xs font-extrabold text-(--g)">
                              {CHOICE_LETTER[idx] ?? idx + 1}
                            </span>
                            <span className="leading-snug">{choice}</span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={!ready}
                        onClick={() => act({ type: "pass" })}
                        className="rounded-control px-3 py-1.5 text-xs font-bold text-ink-2 hover:bg-surface-2 hover:text-ink"
                      >
                        Pass
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={submitTyped} className="space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <input
                          ref={inputRef}
                          type="text"
                          autoComplete="off"
                          autoCorrect="off"
                          spellCheck={false}
                          maxLength={120}
                          value={answerText}
                          onChange={(e) => setAnswerText(e.target.value)}
                          onPaste={() => {
                            pastedRef.current = true;
                          }}
                          placeholder={
                            cur.kind === "number"
                              ? "Enter a number…"
                              : cur.kind === "chain"
                                ? "Name one answer…"
                                : view.phase === "steal"
                                  ? "Type fast to steal…"
                                  : "Type your answer…"
                          }
                          aria-label="Your answer"
                          className="h-12 w-full rounded-[14px] border-2 border-line-edge bg-surface px-3.5 text-base font-semibold text-ink outline-none transition-colors focus:border-(--g)"
                        />
                        {cur.unit ? (
                          <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rounded-full bg-surface-2 px-2 py-0.5 text-xs font-bold text-ink-2">
                            {cur.unit}
                          </span>
                        ) : null}
                      </div>

                      <Button
                        type="submit"
                        aria-label="Send answer"
                        disabled={!ready || !answerText.trim()}
                        className="h-12 shrink-0 px-4"
                      >
                        <Send size={16} aria-hidden="true" />
                        <span className="hidden sm:inline">Send answer</span>
                      </Button>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-ink-2">
                      <span>
                        {rules.multiTry && view.phase === "question" && cur.hotSeat === me
                          ? "Multi-try on — keep guessing until the timer ends."
                          : view.phase === "steal"
                            ? "One shot to steal!"
                            : "Single-shot lock-in."}
                      </span>
                      <button
                        type="button"
                        disabled={!ready}
                        onClick={() => act({ type: "pass" })}
                        className="rounded-control px-2.5 py-1 font-bold text-ink-2 hover:bg-surface-2 hover:text-ink"
                      >
                        Pass
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ) : null}
          </section>
        ) : null}

        {/* ── PHASE 4: Answer Reveal Card ── */}
        {view.phase === "reveal" && view.reveal ? (
          <section className="sabi-pop rounded-[22px] border border-line bg-surface p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-(--g-soft) px-2.5 py-1 text-[11px] font-bold text-(--g)">
                {nicheInfo(view.reveal.niche).name}
              </span>
              {view.reveal.isChain ? (
                <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-bold text-brand-strong">
                  {view.reveal.chainCount ?? 0} named in chain
                </span>
              ) : null}
            </div>

            {view.reveal.flagCode ? (
              <div className="mt-3 flex justify-center">
                <FlagSvg code={view.reveal.flagCode} className="w-32" />
              </div>
            ) : null}

            <p className="mt-3 text-sm font-semibold text-ink-2">{view.reveal.prompt}</p>

            {/* Canonical Answer Highlight */}
            <div className="mt-3 rounded-[16px] border border-(--g)/25 bg-(--g-soft)/75 px-4 py-3.5">
              <p className="text-[10px] font-bold tracking-wider text-(--g) uppercase">
                {view.reveal.isChain ? "Chain round finished" : "Official answer"}
              </p>
              <p className="mt-0.5 font-display text-2xl font-extrabold text-ink">
                {view.reveal.answer}
              </p>
              {view.reveal.explanation ? (
                <p className="mt-1.5 text-sm text-ink-2">{view.reveal.explanation}</p>
              ) : null}
            </div>

            {/* Seat Outcomes & Fair-Play / Autocorrect Pills */}
            {view.reveal.outcomes.length > 0 ? (
              <ul className="mt-4 divide-y divide-line">
                {view.reveal.outcomes.map((o, idx) => (
                  <li
                    key={`${o.seat}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`grid size-5 place-items-center rounded-full ${
                          o.correct
                            ? "bg-brand-soft text-brand-strong"
                            : "bg-danger-soft text-danger-strong"
                        }`}
                      >
                        {o.correct ? (
                          <Check size={12} strokeWidth={3} aria-hidden="true" />
                        ) : (
                          <ShieldAlert size={12} aria-hidden="true" />
                        )}
                      </span>
                      <span className="text-sm font-bold text-ink">
                        {o.seat === me ? "You" : seatName(snap.seats, o.seat)}
                      </span>
                      {o.stolen ? (
                        <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-extrabold text-ink uppercase">
                          Stolen
                        </span>
                      ) : null}
                      {o.matched && o.via && o.via !== "exact" && o.via !== "choice" ? (
                        <span className="rounded-full bg-(--g-soft) px-2 py-0.5 text-[11px] font-semibold text-(--g)">
                          Matched: {o.matched} ({o.via})
                        </span>
                      ) : null}
                      {o.forfeited ? (
                        <span className="rounded-full bg-danger-soft px-2 py-0.5 text-[10px] font-bold text-danger-strong">
                          Tab forfeit
                        </span>
                      ) : (
                        <>
                          {o.leftTab ? (
                            <span className="rounded-full border border-accent/40 bg-accent-soft px-2 py-0.5 text-[10px] font-bold text-ink">
                              Left tab
                            </span>
                          ) : null}
                          {o.pasted ? (
                            <span className="rounded-full border border-accent/40 bg-accent-soft px-2 py-0.5 text-[10px] font-bold text-ink">
                              Pasted
                            </span>
                          ) : null}
                        </>
                      )}
                    </div>

                    <span
                      className={`font-display text-sm font-extrabold tabular-nums ${
                        o.delta > 0
                          ? "text-brand-strong"
                          : o.delta < 0
                            ? "text-danger-strong"
                            : "text-ink-2"
                      }`}
                    >
                      {o.delta > 0 ? `+${o.delta}` : o.delta < 0 ? `${o.delta}` : "0"} pts
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}

            {/* Flag / Suggest Alias trigger */}
            {me !== null && !view.reveal.questionId.startsWith("custom-") ? (
              <div className="mt-3 flex justify-end border-t border-line pt-3">
                <button
                  type="button"
                  onClick={() => setFlagOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-control px-2.5 py-1.5 text-xs font-semibold text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
                >
                  <Flag size={13} aria-hidden="true" />
                  Flag / Suggest alias
                </button>
              </div>
            ) : null}
          </section>
        ) : null}
      </div>

      {/* Report / Suggest Alias Dialog */}
      {view.reveal ? (
        <FlagReportDialog
          open={flagOpen}
          onClose={() => setFlagOpen(false)}
          questionId={view.reveal.questionId}
          prompt={view.reveal.prompt}
          answer={view.reveal.answer}
        />
      ) : null}

      {/* End-of-Game Podium & Awards */}
      {ended ? (
        <SabiResult
          view={view}
          rules={rules}
          seats={snap.seats}
          me={me}
          onRematch={() => send({ t: "rematch" })}
        />
      ) : null}
    </div>
  );
}

function LifelineChip({
  icon,
  label,
  tag,
  left,
  disabled,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  tag?: string;
  left: number;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-all ${
        disabled
          ? "border-line bg-surface-2/60 text-ink-2 opacity-45"
          : "border-(--g)/30 bg-(--g-soft)/70 text-(--g) hover:border-(--g) hover:bg-(--g-soft) active:scale-[0.97]"
      }`}
    >
      {icon}
      <span>{label}</span>
      {tag && left > 0 ? <span className="text-[10px] opacity-80">{tag}</span> : null}
    </button>
  );
}
