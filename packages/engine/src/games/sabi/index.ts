import { err, ok } from "../../result";
import type { GameDefinition, GameEvent, Rng, SeatIndex } from "../../types";
import { sabiBotAction } from "./bots";
import { evaluateChainGuess, evaluateGuess, maskAnswer, normalizeAnswer } from "./matcher";
import {
  basePointsFor,
  sabiBlitz,
  sabiChain,
  sabiKnockout,
  sabiNaija,
  sabiNaijaCulture,
  streakMultiplier,
} from "./rules";
import { sabiActionSchema, sabiRulesSchema } from "./schemas";
import {
  type SabiAction,
  type SabiActiveQuestion,
  type SabiLifeline,
  type SabiPublicQuestion,
  type SabiQuestionItem,
  type SabiReveal,
  type SabiRules,
  type SabiSeatOutcome,
  type SabiState,
  type SabiView,
} from "./types";

const PICK_MS = 8_000;
const WAGER_MS = 10_000;
const STEAL_MS = 6_000;
const REVEAL_MS = 3_200;
const EXTRA_TIME_MS = 10_000;

function emptyLifelines(enabled: boolean): Record<SabiLifeline, number> {
  const n = enabled ? 1 : 0;
  return {
    four_choices: n,
    hint: n,
    fifty_fifty: n,
    extra_time: n,
    double_down: n,
    skip: n,
  };
}

function activeSeats(s: SabiState): SeatIndex[] {
  return s.order.filter((seat) => !s.eliminated.includes(seat));
}

function nextActiveSeat(s: SabiState, fromSeat: SeatIndex): SeatIndex {
  const alive = activeSeats(s);
  if (!alive.length) return fromSeat;
  const idx = alive.indexOf(fromSeat);
  return alive[(idx + 1 + alive.length) % alive.length] ?? alive[0] ?? fromSeat;
}

function prevActiveSeat(s: SabiState, fromSeat: SeatIndex): SeatIndex {
  const alive = activeSeats(s);
  if (!alive.length) return fromSeat;
  const idx = alive.indexOf(fromSeat);
  return alive[(idx - 1 + alive.length) % alive.length] ?? alive[0] ?? fromSeat;
}

function computeRanking(s: SabiState): SeatIndex[][] {
  const alive = new Set(activeSeats(s));
  const seats = Array.from({ length: s.players }, (_, i) => i);
  seats.sort((a, b) => {
    // Survivors rank ahead of eliminated in elimination / chain modes.
    const aAlive = alive.has(a) ? 1 : 0;
    const bAlive = alive.has(b) ? 1 : 0;
    if (aAlive !== bAlive) return bAlive - aAlive;
    // Later elimination ranks higher than earlier elimination.
    if (!aAlive && !bAlive) {
      const aPos = s.eliminated.indexOf(a);
      const bPos = s.eliminated.indexOf(b);
      if (aPos !== bPos) return bPos - aPos;
    }
    const diff = (s.scores[b] ?? 0) - (s.scores[a] ?? 0);
    if (diff !== 0) return diff;
    return (s.stats[b]?.correct ?? 0) - (s.stats[a]?.correct ?? 0);
  });

  const groups: SeatIndex[][] = [];
  for (const seat of seats) {
    const prev = groups.at(-1);
    const rep = prev?.[0];
    if (
      prev &&
      rep !== undefined &&
      alive.has(seat) === alive.has(rep) &&
      (s.scores[seat] ?? 0) === (s.scores[rep] ?? 0) &&
      (s.stats[seat]?.correct ?? 0) === (s.stats[rep]?.correct ?? 0) &&
      (alive.has(seat) || s.eliminated.indexOf(seat) === s.eliminated.indexOf(rep))
    ) {
      prev.push(seat);
    } else {
      groups.push([seat]);
    }
  }
  return groups;
}

function effectiveTurnMs(s: SabiState, rules: SabiRules): number {
  let secs = rules.turnSeconds;
  if (rules.mode === "elimination") {
    secs = Math.max(7, rules.turnSeconds - Math.floor(s.roundNum / 2));
  } else if (rules.mode === "chain") {
    const passCount = s.current?.chainPassCount ?? 0;
    secs = Math.max(6, rules.turnSeconds - Math.floor(passCount / 3));
  }
  return secs * 1000;
}

function buildActiveQuestion(
  item: SabiQuestionItem,
  rules: SabiRules,
  rng: Rng,
  hotSeat: SeatIndex | null,
  isFinalWager: boolean,
): SabiActiveQuestion {
  const rawChoices =
    item.kind === "tf"
      ? ["True", "False"]
      : item.kind === "chain"
        ? []
        : [
            item.answer,
            ...item.distractors
              .filter((d) => normalizeAnswer(d) !== normalizeAnswer(item.answer))
              .slice(0, 3),
          ];
  const choices = rawChoices.length >= 2 ? rng.shuffle(rawChoices) : [];
  const correctChoice = choices.findIndex(
    (c) => normalizeAnswer(c) === normalizeAnswer(item.answer),
  );

  const asChoice =
    item.kind === "chain"
      ? false
      : item.kind === "tf"
        ? true
        : choices.length < 2
          ? false
          : rules.answerMode === "choice" ||
            (rules.answerMode === "mixed" && item.difficulty === 3);

  return {
    item,
    choices,
    correctChoice: Math.max(0, correctChoice),
    asChoice,
    usedFourChoices: false,
    usedHint: false,
    eliminatedChoices: [],
    doubled: false,
    extraTimeUsed: false,
    isFinalWager,
    chainUsed: [],
    chainUsedNorm: [],
    chainPassCount: 0,
    done: [],
    outcomes: [],
    guesses: [],
    hotSeat,
    missedSeat: null,
  };
}

function targetDifficulty(s: SabiState, rules: SabiRules, isFinalWager: boolean): 1 | 2 | 3 | null {
  if (isFinalWager) return 3;
  if (rules.difficulty === "easy") return 1;
  if (rules.difficulty === "medium") return 2;
  if (rules.difficulty === "hard") return 3;
  if (rules.difficulty === "mixed") return null;
  // Escalating: first third easy, middle third medium, final third hard.
  const denom = Math.max(1, s.totalMain);
  const progress = s.questionNum / denom;
  if (progress < 0.34) return 1;
  if (progress < 0.7) return 2;
  return 3;
}

function popQuestion(
  deck: SabiQuestionItem[],
  preferredNiche: string | null,
  preferredDiff: 1 | 2 | 3 | null,
): SabiQuestionItem | null {
  if (!deck.length) return null;
  let idx = -1;
  if (preferredNiche && preferredDiff !== null) {
    idx = deck.findIndex((q) => q.niche === preferredNiche && q.difficulty === preferredDiff);
  }
  if (idx === -1 && preferredNiche) {
    idx = deck.findIndex((q) => q.niche === preferredNiche);
  }
  if (idx === -1 && preferredDiff !== null) {
    idx = deck.findIndex((q) => q.difficulty === preferredDiff);
  }
  if (idx === -1) idx = 0;
  const [picked] = deck.splice(idx, 1);
  return picked ?? null;
}

function distinctNiches(deck: readonly SabiQuestionItem[], rng: Rng): string[] {
  const uniq = [...new Set(deck.map((q) => q.niche))];
  return rng.shuffle(uniq).slice(0, 3);
}

function speedBonus(base: number, elapsedMs: number, limitMs: number): number {
  if (limitMs <= 0) return 0;
  const ratio = Math.max(0, Math.min(1, 1 - elapsedMs / limitMs));
  // Answering under ~5s gives up to +50% speed bonus (makes Googling unrewarding).
  return Math.round(base * 0.5 * ratio);
}

function draft(s: SabiState): SabiState {
  return {
    ...s,
    order: [...s.order],
    scores: [...s.scores],
    streaks: [...s.streaks],
    lives: [...s.lives],
    eliminated: [...s.eliminated],
    lifelines: s.lifelines.map((l) => ({ ...l })),
    stats: s.stats.map((st) => ({ ...st })),
    pickOptions: [...s.pickOptions],
    wagers: [...s.wagers],
    current: s.current
      ? {
          ...s.current,
          choices: [...s.current.choices],
          eliminatedChoices: [...s.current.eliminatedChoices],
          chainUsed: [...s.current.chainUsed],
          chainUsedNorm: [...s.current.chainUsedNorm],
          done: [...s.current.done],
          outcomes: s.current.outcomes.map((o) => ({ ...o })),
          guesses: s.current.guesses.map((g) => ({ ...g })),
        }
      : null,
    reveal: s.reveal ? { ...s.reveal, outcomes: s.reveal.outcomes.map((o) => ({ ...o })) } : null,
    deck: [...s.deck],
    chainDeck: [...s.chainDeck],
    usedIds: [...s.usedIds],
    places: s.places ? s.places.map((g) => [...g]) : null,
  };
}

function startTurn(d: SabiState, rules: SabiRules, rng: Rng, now: number, events: GameEvent[]) {
  const alive = activeSeats(d);
  // Check termination conditions first.
  const isElim = rules.mode === "elimination" || rules.mode === "chain";
  const maxTurns = isElim ? Math.max(24, d.players * rules.lives * 4) : d.totalMain;
  if (
    (isElim && alive.length <= 1) ||
    (isElim && d.questionNum >= maxTurns) ||
    (!isElim &&
      d.questionNum >= d.totalMain &&
      (!rules.finalWager || d.finalWagerDone || !d.deck.length)) ||
    (rules.mode === "chain" && !d.chainDeck.length) ||
    (rules.mode !== "chain" && !d.deck.length)
  ) {
    d.phase = "ended";
    d.phaseEndsAt = null;
    d.current = null;
    d.places = computeRanking(d);
    events.push({ type: "game_over" });
    return;
  }

  // Trigger Final Wager right after main questions finish (Hot Seat & Blitz).
  if (!isElim && d.questionNum >= d.totalMain && rules.finalWager && !d.finalWagerDone) {
    d.phase = "wager";
    d.phaseStartedAt = now;
    d.phaseEndsAt = now + WAGER_MS;
    d.wagers = Array<number | null>(d.players).fill(null);
    d.current = null;
    d.reveal = null;
    events.push({ type: "wager_open" });
    return;
  }

  // Optional Bonus Chain round at the halfway mark of Hot Seat!
  if (
    rules.mode === "hot_seat" &&
    rules.bonusChain &&
    !d.bonusChainDone &&
    d.chainDeck.length > 0 &&
    d.totalMain >= 4 &&
    d.questionNum === Math.floor(d.totalMain / 2)
  ) {
    d.bonusChainDone = true;
    const item = d.chainDeck.shift() as SabiQuestionItem;
    const hotSeat = alive[d.turnIdx % alive.length] ?? alive[0] ?? 0;
    d.current = buildActiveQuestion(item, rules, rng, hotSeat, false);
    d.usedIds.push(item.id);
    d.phase = "question";
    d.phaseStartedAt = now;
    d.phaseEndsAt = now + Math.max(8_000, Math.min(rules.turnSeconds * 1000, 12_000));
    d.reveal = null;
    events.push({ type: "question", id: item.id, niche: item.niche, kind: "chain", seat: hotSeat });
    return;
  }

  // Chain mode: draw next Chain prompt.
  if (rules.mode === "chain") {
    const item = d.chainDeck.shift();
    if (!item) {
      d.phase = "ended";
      d.phaseEndsAt = null;
      d.places = computeRanking(d);
      return;
    }
    const hotSeat = alive[d.turnIdx % alive.length] ?? alive[0] ?? 0;
    d.current = buildActiveQuestion(item, rules, rng, hotSeat, false);
    d.usedIds.push(item.id);
    d.phase = "question";
    d.phaseStartedAt = now;
    d.phaseEndsAt = now + effectiveTurnMs(d, rules);
    d.reveal = null;
    events.push({ type: "question", id: item.id, niche: item.niche, kind: "chain", seat: hotSeat });
    return;
  }

  // Category Pick / Sabotage phase (when enabled & 2+ niches remain in deck).
  const hotSeat =
    rules.mode === "blitz" ? null : (alive[d.turnIdx % alive.length] ?? alive[0] ?? 0);
  if (rules.categoryPick !== "off" && d.chosenNiche === null) {
    const opts = distinctNiches(d.deck, rng);
    if (opts.length >= 2) {
      const target = hotSeat ?? alive[d.turnIdx % alive.length] ?? 0;
      const picker =
        rules.categoryPick === "sabotage" && alive.length >= 2 ? prevActiveSeat(d, target) : target;
      d.phase = "pick_category";
      d.phaseStartedAt = now;
      d.phaseEndsAt = now + PICK_MS;
      d.pickSeat = picker;
      d.pickTarget = target;
      d.pickOptions = opts;
      d.current = null;
      d.reveal = null;
      events.push({ type: "pick_category", picker, target, options: opts });
      return;
    }
  }

  // Draw the next standard question.
  const prefDiff = targetDifficulty(d, rules, false);
  const item = popQuestion(d.deck, d.chosenNiche, prefDiff);
  d.chosenNiche = null;
  d.pickSeat = null;
  d.pickTarget = null;
  d.pickOptions = [];
  if (!item) {
    d.phase = "ended";
    d.phaseEndsAt = null;
    d.places = computeRanking(d);
    return;
  }
  d.current = buildActiveQuestion(item, rules, rng, hotSeat, false);
  d.usedIds.push(item.id);
  d.phase = "question";
  d.phaseStartedAt = now;
  d.phaseEndsAt = now + effectiveTurnMs(d, rules);
  d.reveal = null;
  events.push({
    type: "question",
    id: item.id,
    niche: item.niche,
    kind: item.kind,
    seat: hotSeat,
  });
}

function finishToReveal(d: SabiState, now: number, events: GameEvent[]) {
  const cur = d.current;
  if (!cur) return;
  const rev: SabiReveal = {
    questionId: cur.item.id,
    niche: cur.item.niche,
    kind: cur.item.kind,
    prompt: cur.item.prompt,
    answer: cur.item.answer,
    explanation: cur.item.explanation,
    flagCode: cur.item.meta?.flagCode,
    isFinalWager: cur.isFinalWager,
    isChain: cur.item.kind === "chain",
    chainCount: cur.item.kind === "chain" ? cur.chainUsed.length : undefined,
    outcomes: cur.outcomes,
  };
  d.reveal = rev;
  d.current = null;
  d.phase = "reveal";
  d.phaseStartedAt = now;
  d.phaseEndsAt = null;
  if (cur.isFinalWager) {
    d.finalWagerDone = true;
  } else {
    d.questionNum += 1;
    const alive = activeSeats(d);
    d.turnIdx = alive.length ? (d.turnIdx + 1) % alive.length : 0;
    if (d.turnIdx === 0) d.roundNum += 1;
  }
  events.push({ type: "reveal", answer: rev.answer, outcomes: rev.outcomes });
}

function awardCorrect(
  d: SabiState,
  seat: SeatIndex,
  rules: SabiRules,
  now: number,
  extra: {
    matched: string;
    via: SabiSeatOutcome["via"];
    stolen?: boolean;
    leftTab?: boolean;
    pasted?: boolean;
  },
): SabiSeatOutcome {
  const cur = d.current as SabiActiveQuestion;
  const elapsed = Math.max(0, now - d.phaseStartedAt);
  const limitMs = d.phaseEndsAt
    ? Math.max(1000, d.phaseEndsAt - d.phaseStartedAt)
    : rules.turnSeconds * 1000;
  const st = d.stats[seat];
  if (st) {
    st.answered += 1;
    st.correct += 1;
    if (st.fastestMs === null || elapsed < st.fastestMs) st.fastestMs = elapsed;
    if (extra.stolen) st.steals += 1;
  }

  d.streaks[seat] = (d.streaks[seat] ?? 0) + 1;
  if (st && (d.streaks[seat] ?? 0) > st.bestStreak) st.bestStreak = d.streaks[seat] ?? 0;

  let delta: number;
  if (cur.isFinalWager) {
    delta = Math.max(50, d.wagers[seat] ?? 0);
  } else if (extra.stolen) {
    delta = Math.round(basePointsFor(cur.item.difficulty) * 0.6);
  } else {
    const base = basePointsFor(cur.item.difficulty);
    const speed = speedBonus(base, elapsed, limitMs);
    let raw = base + speed;
    if (cur.usedFourChoices) raw = Math.round(raw * 0.5);
    else if (cur.usedHint) raw = Math.round(raw * 0.75);
    const mult = streakMultiplier(d.streaks[seat] ?? 1, rules.streaks);
    delta = Math.round(raw * mult * (cur.doubled ? 2 : 1));
  }

  d.scores[seat] = (d.scores[seat] ?? 0) + delta;
  return {
    seat,
    correct: true,
    delta,
    matched: extra.matched,
    via: extra.via,
    stolen: extra.stolen,
    leftTab: extra.leftTab,
    pasted: extra.pasted,
    ms: elapsed,
  };
}

function recordMiss(
  d: SabiState,
  seat: SeatIndex,
  rules: SabiRules,
  extra?: { leftTab?: boolean; pasted?: boolean; forfeited?: boolean },
): SabiSeatOutcome {
  const cur = d.current as SabiActiveQuestion;
  const st = d.stats[seat];
  if (st) st.answered += 1;
  d.streaks[seat] = 0;

  let delta = 0;
  if (cur.isFinalWager) {
    delta = -(d.wagers[seat] ?? 0);
  } else if (cur.doubled) {
    delta = -Math.round(basePointsFor(cur.item.difficulty) * 0.5);
  }
  d.scores[seat] = Math.max(0, (d.scores[seat] ?? 0) + delta);

  if (rules.mode === "elimination" || rules.mode === "chain") {
    const left = Math.max(0, (d.lives[seat] ?? 1) - 1);
    d.lives[seat] = left;
    if (left === 0 && !d.eliminated.includes(seat)) {
      d.eliminated.push(seat);
    }
  }

  return {
    seat,
    correct: false,
    delta,
    leftTab: extra?.leftTab,
    pasted: extra?.pasted,
    forfeited: extra?.forfeited,
  };
}

function prepareDeck(
  fallbackBank: readonly SabiQuestionItem[],
  rules: SabiRules,
  rng: Rng,
): { deck: SabiQuestionItem[]; chainDeck: SabiQuestionItem[] } {
  const custom: SabiQuestionItem[] = (rules.customQuestions ?? []).map((cq, i) => ({
    id: `custom-${i}`,
    niche: "custom",
    kind: "qa",
    difficulty: 2,
    prompt: cq.prompt,
    answer: cq.answer,
    aliases: [...cq.aliases],
    distractors: [...cq.distractors],
  }));

  const allNiches = rules.niches.length === 0 || rules.niches.includes("all");
  const wanted = new Set(rules.niches);

  const rawStandard = fallbackBank.filter((q) => {
    if (q.kind === "chain") return false;
    if (!allNiches && !wanted.has(q.niche)) return false;
    if (!rules.mixedFormats && q.kind !== "qa") return false;
    return true;
  });
  const fallbackStandard =
    rawStandard.length >= 10 ? rawStandard : fallbackBank.filter((q) => q.kind !== "chain");

  const rawChains = fallbackBank.filter((q) => {
    if (q.kind !== "chain") return false;
    return allNiches || wanted.has("chains") || wanted.has(q.niche);
  });
  const fallbackChains =
    rawChains.length >= 2 ? rawChains : fallbackBank.filter((q) => q.kind === "chain");

  // Put host custom questions first (shuffled), followed by a large shuffled slice of the bank (max 120 in DO state).
  const stdDeck = [...rng.shuffle(custom), ...rng.shuffle(fallbackStandard)].slice(0, 120);
  const chainDeck = rng.shuffle(fallbackChains).slice(0, 24);
  return { deck: stdDeck, chainDeck };
}

/** Creates a pure Sabi GameDefinition backed by `fallbackBank` (or a per-match Neon deck). */
export function createSabiGame(
  fallbackBank: readonly SabiQuestionItem[],
): GameDefinition<SabiState, SabiAction, SabiView, SabiRules> {
  return {
    slug: "sabi",
    minPlayers: 2,
    maxPlayers: 8,
    presets: {
      naija: sabiNaija,
      culture: sabiNaijaCulture,
      blitz: sabiBlitz,
      knockout: sabiKnockout,
      chain: sabiChain,
    },
    ruleSchema: sabiRulesSchema,
    actionSchema: sabiActionSchema,

    setup(players, { rules, rng, now }, first = 0) {
      const order = Array.from({ length: players }, (_, i) => (first + i) % players);
      const { deck, chainDeck } = prepareDeck(fallbackBank, rules, rng);
      const totalMain =
        rules.mode === "blitz"
          ? rules.rounds
          : rules.mode === "hot_seat"
            ? rules.rounds * players
            : 0;

      const s: SabiState = {
        players,
        order,
        turnIdx: 0,
        questionNum: 0,
        totalMain,
        roundNum: 0,
        phase: "question",
        phaseStartedAt: now,
        phaseEndsAt: now + rules.turnSeconds * 1000,
        scores: Array<number>(players).fill(0),
        streaks: Array<number>(players).fill(0),
        lives: Array<number>(players).fill(rules.lives),
        eliminated: [],
        lifelines: Array.from({ length: players }, () => emptyLifelines(rules.lifelines)),
        stats: Array.from({ length: players }, () => ({
          correct: 0,
          answered: 0,
          bestStreak: 0,
          steals: 0,
          fastestMs: null,
        })),
        pickSeat: null,
        pickTarget: null,
        pickOptions: [],
        chosenNiche: null,
        wagers: Array<number | null>(players).fill(null),
        finalWagerDone: false,
        bonusChainDone: false,
        current: null,
        reveal: null,
        deck,
        chainDeck,
        usedIds: [],
        places: null,
      };
      startTurn(s, rules, rng, now, []);
      return s;
    },

    currentSeats(s) {
      if (s.places || s.phase === "ended" || s.phase === "reveal") return [];
      if (s.phase === "pick_category") return s.pickSeat !== null ? [s.pickSeat] : [];
      if (s.phase === "wager") {
        return activeSeats(s).filter((seat) => s.wagers[seat] === null);
      }
      const cur = s.current;
      if (!cur) return [];
      if (s.phase === "steal") {
        return activeSeats(s).filter((seat) => seat !== cur.missedSeat && !cur.done.includes(seat));
      }
      if (cur.hotSeat !== null) {
        return cur.done.includes(cur.hotSeat) ? [] : [cur.hotSeat];
      }
      // Blitz / Final Wager: all active seats who haven't locked in yet.
      return activeSeats(s).filter((seat) => !cur.done.includes(seat));
    },

    legalActions(s, seat, rules) {
      if (!this.currentSeats(s).includes(seat)) return [];
      if (s.phase === "pick_category") {
        return s.pickOptions.map((niche) => ({ type: "pick_category", niche }));
      }
      if (s.phase === "wager") {
        const max = Math.floor(Math.max(0, s.scores[seat] ?? 0) * 0.5);
        const amounts = [...new Set([0, Math.floor(max / 2), max])];
        return amounts.map((amount) => ({ type: "set_wager", amount }));
      }
      const cur = s.current;
      if (!cur) return [];
      const out: SabiAction[] = [{ type: "pass" }];
      if (cur.asChoice) {
        cur.choices.forEach((_, idx) => {
          if (!cur.eliminatedChoices.includes(idx)) out.push({ type: "submit", choice: idx });
        });
      } else {
        out.push({ type: "submit", text: cur.item.answer });
      }
      if (
        s.phase === "question" &&
        rules.lifelines &&
        cur.hotSeat === seat &&
        cur.item.kind !== "chain"
      ) {
        const bag = s.lifelines[seat];
        if (bag) {
          if (bag.four_choices > 0 && !cur.asChoice && cur.choices.length >= 2)
            out.push({ type: "lifeline", kind: "four_choices" });
          if (bag.hint > 0 && !cur.asChoice && !cur.usedHint)
            out.push({ type: "lifeline", kind: "hint" });
          if (
            bag.fifty_fifty > 0 &&
            cur.asChoice &&
            cur.choices.length >= 4 &&
            cur.eliminatedChoices.length === 0
          )
            out.push({ type: "lifeline", kind: "fifty_fifty" });
          if (bag.extra_time > 0 && !cur.extraTimeUsed)
            out.push({ type: "lifeline", kind: "extra_time" });
          if (bag.double_down > 0 && !cur.doubled && !cur.isFinalWager && cur.guesses.length === 0)
            out.push({ type: "lifeline", kind: "double_down" });
          if (bag.skip > 0 && !cur.isFinalWager && s.deck.length > 0)
            out.push({ type: "lifeline", kind: "skip" });
        }
      }
      return out;
    },

    apply(s, { seat, action }, { rules, rng, now }) {
      if (s.places || s.phase === "ended") return err("GAME_OVER");
      const d = draft(s);
      const events: GameEvent[] = [];

      // Server autoAdvance from reveal → next turn.
      if (action.type === "advance") {
        if (d.phase !== "reveal") return err("ILLEGAL_MOVE");
        startTurn(d, rules, rng, now, events);
        return ok(d, events);
      }

      if (!this.currentSeats(d).includes(seat)) return err("NOT_YOUR_TURN");

      if (d.phase === "pick_category") {
        if (action.type !== "pick_category" || !d.pickOptions.includes(action.niche)) {
          return err("ILLEGAL_MOVE");
        }
        d.chosenNiche = action.niche;
        events.push({ type: "category_picked", seat, niche: action.niche });
        startTurn(d, rules, rng, now, events);
        return ok(d, events);
      }

      if (d.phase === "wager") {
        if (action.type !== "set_wager") return err("ILLEGAL_MOVE");
        const max = Math.floor(Math.max(0, d.scores[seat] ?? 0) * 0.5);
        const clamped = Math.max(0, Math.min(max, Math.floor(action.amount)));
        d.wagers[seat] = clamped;
        events.push({ type: "wager_locked", seat });
        // Once every active seat locked in a wager, launch the Final Wager question!
        if (activeSeats(d).every((x) => d.wagers[x] !== null)) {
          const item = popQuestion(d.deck, null, 3);
          if (!item) {
            d.phase = "ended";
            d.phaseEndsAt = null;
            d.places = computeRanking(d);
            return ok(d, events);
          }
          d.current = buildActiveQuestion(item, rules, rng, null, true);
          d.usedIds.push(item.id);
          d.phase = "question";
          d.phaseStartedAt = now;
          d.phaseEndsAt = now + Math.max(rules.turnSeconds, 18) * 1000;
          events.push({ type: "final_wager_start", id: item.id, niche: item.niche });
        }
        return ok(d, events);
      }

      const cur = d.current;
      if (!cur) return err("ILLEGAL_MOVE");

      // Lifelines (Hot Seat / Elimination own turn only).
      if (action.type === "lifeline") {
        if (
          d.phase !== "question" ||
          !rules.lifelines ||
          cur.hotSeat !== seat ||
          cur.item.kind === "chain"
        ) {
          return err("NOT_ALLOWED");
        }
        const bag = d.lifelines[seat];
        if (!bag || (bag[action.kind] ?? 0) <= 0) return err("NOT_ALLOWED");
        switch (action.kind) {
          case "four_choices":
            if (cur.asChoice || cur.choices.length < 2) return err("ILLEGAL_MOVE");
            bag.four_choices -= 1;
            cur.asChoice = true;
            cur.usedFourChoices = true;
            events.push({ type: "lifeline", seat, kind: "four_choices" });
            return ok(d, events);
          case "hint":
            if (cur.asChoice || cur.usedHint) return err("ILLEGAL_MOVE");
            bag.hint -= 1;
            cur.usedHint = true;
            events.push({ type: "lifeline", seat, kind: "hint" });
            return ok(d, events);
          case "fifty_fifty": {
            if (!cur.asChoice || cur.choices.length < 4 || cur.eliminatedChoices.length > 0) {
              return err("ILLEGAL_MOVE");
            }
            bag.fifty_fifty -= 1;
            const wrongIdxs = rng.shuffle(
              cur.choices.map((_, idx) => idx).filter((idx) => idx !== cur.correctChoice),
            );
            cur.eliminatedChoices = wrongIdxs.slice(0, 2);
            events.push({ type: "lifeline", seat, kind: "fifty_fifty" });
            return ok(d, events);
          }
          case "extra_time":
            if (cur.extraTimeUsed || d.phaseEndsAt === null) return err("ILLEGAL_MOVE");
            bag.extra_time -= 1;
            cur.extraTimeUsed = true;
            d.phaseEndsAt += EXTRA_TIME_MS;
            events.push({ type: "lifeline", seat, kind: "extra_time" });
            return ok(d, events);
          case "double_down":
            if (cur.doubled || cur.isFinalWager || cur.guesses.length > 0)
              return err("ILLEGAL_MOVE");
            bag.double_down -= 1;
            cur.doubled = true;
            events.push({ type: "lifeline", seat, kind: "double_down" });
            return ok(d, events);
          case "skip": {
            if (cur.isFinalWager || d.deck.length === 0) return err("ILLEGAL_MOVE");
            bag.skip -= 1;
            const replacement = popQuestion(d.deck, cur.item.niche, cur.item.difficulty);
            if (!replacement) return err("ILLEGAL_MOVE");
            d.current = buildActiveQuestion(replacement, rules, rng, seat, false);
            d.usedIds.push(replacement.id);
            d.phaseStartedAt = now;
            d.phaseEndsAt = now + effectiveTurnMs(d, rules);
            events.push({ type: "lifeline", seat, kind: "skip" });
            return ok(d, events);
          }
        }
      }

      // Strict Exam Mode tab forfeit.
      if (action.type === "tab_forfeit") {
        if (!rules.strictExam) return err("NOT_ALLOWED");
        const out = recordMiss(d, seat, rules, { leftTab: true, forfeited: true });
        cur.outcomes.push(out);
        cur.done.push(seat);
        events.push({ type: "miss", seat, forfeited: true });
        if (cur.hotSeat === seat) {
          finishToReveal(d, now, events);
        } else if (activeSeats(d).every((x) => cur.done.includes(x))) {
          finishToReveal(d, now, events);
        }
        return ok(d, events);
      }

      // Pass / Timeout.
      if (action.type === "pass") {
        if (d.phase === "steal") {
          cur.done.push(seat);
          const others = activeSeats(d).filter((x) => x !== cur.missedSeat);
          if (others.every((x) => cur.done.includes(x))) {
            finishToReveal(d, now, events);
          }
          return ok(d, events);
        }

        // Chain mode / bonus chain: passing/timing out ends the chain & penalizes the holder.
        if (cur.item.kind === "chain") {
          const miss = recordMiss(d, seat, rules);
          cur.outcomes.push(miss);
          events.push({ type: "chain_bust", seat });
          finishToReveal(d, now, events);
          return ok(d, events);
        }

        // Hot Seat / Elimination / Blitz / Final Wager miss:
        const miss = recordMiss(d, seat, rules);
        cur.outcomes.push(miss);
        cur.done.push(seat);
        events.push({ type: "miss", seat });

        if (cur.hotSeat === seat) {
          // Open Rebound Steal window in Hot Seat if enabled and another active player exists!
          const stealers = activeSeats(d).filter((x) => x !== seat);
          if (
            rules.mode === "hot_seat" &&
            rules.reboundSteal &&
            stealers.length > 0 &&
            !cur.isFinalWager
          ) {
            d.phase = "steal";
            cur.missedSeat = seat;
            cur.done = [seat];
            d.phaseStartedAt = now;
            d.phaseEndsAt = now + STEAL_MS;
            events.push({ type: "steal_open", missedSeat: seat });
            return ok(d, events);
          }
          finishToReveal(d, now, events);
          return ok(d, events);
        }

        // Blitz / Final Wager: reveal once everyone is done.
        if (activeSeats(d).every((x) => cur.done.includes(x))) {
          finishToReveal(d, now, events);
        }
        return ok(d, events);
      }

      // Submit answer (text or choice).
      if (action.type !== "submit") return err("BAD_ACTION");

      // ── Chain mode / Bonus Chain pass-the-mic logic ──
      if (cur.item.kind === "chain") {
        const text = (action.text ?? "").trim();
        if (!text) return err("BAD_ACTION");
        const res = evaluateChainGuess(
          text,
          cur.item.aliases,
          cur.chainUsedNorm,
          rules.autocorrect,
        );
        if (res.status === "correct") {
          cur.chainUsed.push(res.matched);
          cur.chainUsedNorm.push(res.norm);
          cur.chainPassCount += 1;
          cur.guesses = [
            ...cur.guesses.slice(-10),
            { seat, text: res.matched, status: "correct", at: now },
          ];
          const pts = 50 + Math.min(100, cur.chainPassCount * 10);
          d.scores[seat] = (d.scores[seat] ?? 0) + pts;
          const st = d.stats[seat];
          if (st) {
            st.correct += 1;
            st.answered += 1;
          }
          events.push({ type: "chain_hit", seat, matched: res.matched, delta: pts });

          // Safety cap: if 18+ chain passes in one round, celebrate & end round cleanly!
          const cap = Math.min(18, cur.item.aliases.length);
          if (cur.chainPassCount >= cap) {
            cur.outcomes.push({
              seat,
              correct: true,
              delta: pts,
              matched: res.matched,
              via: res.via,
            });
            finishToReveal(d, now, events);
            return ok(d, events);
          }

          // Pass the mic to the next active seat with a slightly tighter clock!
          const nextSeat = nextActiveSeat(d, seat);
          cur.hotSeat = nextSeat;
          d.phaseStartedAt = now;
          d.phaseEndsAt = now + effectiveTurnMs(d, rules);
          return ok(d, events);
        }
        if (res.status === "duplicate") {
          cur.guesses = [...cur.guesses.slice(-10), { seat, text, status: "duplicate", at: now }];
          events.push({ type: "guess_feedback", seat, status: "duplicate", text });
          return ok(d, events);
        }
        if (res.status === "close") {
          cur.guesses = [
            ...cur.guesses.slice(-10),
            { seat, text, status: "close", hint: "spelling", at: now },
          ];
          events.push({ type: "guess_feedback", seat, status: "close", hint: "spelling" });
          return ok(d, events);
        }
        cur.guesses = [...cur.guesses.slice(-10), { seat, text, status: "wrong", at: now }];
        events.push({ type: "guess_feedback", seat, status: "wrong", text });
        if (!rules.multiTry) {
          const miss = recordMiss(d, seat, rules);
          cur.outcomes.push(miss);
          finishToReveal(d, now, events);
        }
        return ok(d, events);
      }

      // ── Standard / TF / Number / Flag / Riddle evaluation ──
      let isRight = false;
      let matched = cur.item.answer;
      let via: SabiSeatOutcome["via"] = "exact";
      let closeHint: "spelling" | "specific" | undefined;
      let displayText = "";

      if (cur.asChoice) {
        if (
          action.choice === undefined ||
          action.choice < 0 ||
          action.choice >= cur.choices.length ||
          cur.eliminatedChoices.includes(action.choice)
        ) {
          return err("ILLEGAL_MOVE");
        }
        isRight = action.choice === cur.correctChoice;
        via = "choice";
        displayText = cur.choices[action.choice] ?? "";
      } else {
        const text = (action.text ?? "").trim();
        if (!text) return err("BAD_ACTION");
        displayText = text;
        const evalRes = evaluateGuess(text, cur.item, rules.autocorrect);
        if (evalRes.status === "correct") {
          isRight = true;
          matched = evalRes.matched;
          via = evalRes.via;
        } else if (evalRes.status === "close") {
          closeHint = evalRes.hint;
        }
      }

      // Rebound Steal submission (single-shot race: first correct steals immediately!).
      if (d.phase === "steal") {
        if (isRight) {
          const win = awardCorrect(d, seat, rules, now, {
            matched,
            via,
            stolen: true,
            leftTab: action.leftTab,
            pasted: action.pasted,
          });
          cur.outcomes.push(win);
          events.push({ type: "stolen", seat, delta: win.delta, matched });
          finishToReveal(d, now, events);
          return ok(d, events);
        }
        cur.done.push(seat);
        cur.guesses = [
          ...cur.guesses.slice(-10),
          { seat, text: displayText, status: "wrong", at: now },
        ];
        events.push({ type: "steal_miss", seat });
        const others = activeSeats(d).filter((x) => x !== cur.missedSeat);
        if (others.every((x) => cur.done.includes(x))) {
          finishToReveal(d, now, events);
        }
        return ok(d, events);
      }

      // Active question submission:
      if (isRight) {
        const win = awardCorrect(d, seat, rules, now, {
          matched,
          via,
          leftTab: action.leftTab,
          pasted: action.pasted,
        });
        cur.outcomes.push(win);
        cur.done.push(seat);
        events.push({ type: "correct", seat, delta: win.delta, matched, via });
        if (cur.hotSeat === seat || activeSeats(d).every((x) => cur.done.includes(x))) {
          finishToReveal(d, now, events);
        }
        return ok(d, events);
      }

      // Wrong or Close submission!
      const canRetry = !cur.asChoice && rules.multiTry && cur.hotSeat === seat;
      if (canRetry) {
        const entry = {
          seat,
          text: displayText,
          status: closeHint ? ("close" as const) : ("wrong" as const),
          hint: closeHint,
          at: now,
        };
        cur.guesses = [...cur.guesses.slice(-10), entry];
        events.push({
          type: "guess_feedback",
          seat,
          status: entry.status,
          hint: closeHint,
          text: closeHint ? undefined : displayText,
        });
        return ok(d, events);
      }

      // Single-shot / Choice / Blitz miss locks this seat out.
      const miss = recordMiss(d, seat, rules, { leftTab: action.leftTab, pasted: action.pasted });
      cur.outcomes.push(miss);
      cur.done.push(seat);
      if (!cur.asChoice) {
        cur.guesses = [
          ...cur.guesses.slice(-10),
          { seat, text: displayText, status: "wrong", at: now },
        ];
      }
      events.push({ type: "miss", seat });

      if (cur.hotSeat === seat) {
        const stealers = activeSeats(d).filter((x) => x !== seat);
        if (
          rules.mode === "hot_seat" &&
          rules.reboundSteal &&
          stealers.length > 0 &&
          !cur.isFinalWager
        ) {
          d.phase = "steal";
          cur.missedSeat = seat;
          cur.done = [seat];
          d.phaseStartedAt = now;
          d.phaseEndsAt = now + STEAL_MS;
          events.push({ type: "steal_open", missedSeat: seat });
          return ok(d, events);
        }
        finishToReveal(d, now, events);
        return ok(d, events);
      }

      if (activeSeats(d).every((x) => cur.done.includes(x))) {
        finishToReveal(d, now, events);
      }
      return ok(d, events);
    },

    timeoutAction(s, _seat, _rules, rng) {
      if (s.phase === "pick_category") {
        const niche =
          s.pickOptions[rng.int(Math.max(1, s.pickOptions.length))] ?? s.pickOptions[0] ?? "all";
        return { type: "pick_category", niche };
      }
      if (s.phase === "wager") return { type: "set_wager", amount: 0 };
      return { type: "pass" };
    },

    autoAdvance(s) {
      if (s.phase === "reveal" && !s.places) {
        return { seat: s.order[0] ?? 0, action: { type: "advance" }, afterMs: REVEAL_MS };
      }
      return null;
    },

    turnDeadline(s, seat) {
      if (!this.currentSeats(s).includes(seat)) return null;
      return s.phaseEndsAt;
    },

    timeoutCounts(s) {
      return s.phase !== "steal" && s.phase !== "reveal";
    },

    botThinkMs(s) {
      if (s.phase === "pick_category") return [700, 1400];
      if (s.phase === "wager") return [800, 1600];
      if (s.phase === "steal") return [900, 2200];
      return [1400, 3600];
    },

    view(s, viewer): SabiView {
      const you = viewer === "spectator" ? null : viewer;
      const alive = activeSeats(s);
      const turnSeat =
        s.current?.hotSeat ?? alive[s.turnIdx % Math.max(1, alive.length)] ?? s.order[0] ?? 0;

      const current: SabiPublicQuestion | null = s.current
        ? {
            id: s.current.item.id,
            niche: s.current.item.niche,
            kind: s.current.item.kind,
            difficulty: s.current.item.difficulty,
            prompt: s.current.item.prompt,
            flagCode: s.current.item.meta?.flagCode,
            unit: s.current.item.meta?.unit,
            choices: s.current.asChoice ? s.current.choices : [],
            asChoice: s.current.asChoice,
            eliminatedChoices: s.current.eliminatedChoices,
            hintMask: s.current.usedHint ? maskAnswer(s.current.item.answer) : null,
            usedFourChoices: s.current.usedFourChoices,
            doubled: s.current.doubled,
            extraTimeUsed: s.current.extraTimeUsed,
            isFinalWager: s.current.isFinalWager,
            chainUsed: s.current.chainUsed,
            chainPassCount: s.current.chainPassCount,
            done: s.current.done,
            // In Blitz / Final Wager, only show your own guesses so nobody copies answers mid-question.
            guesses:
              s.current.hotSeat !== null
                ? s.current.guesses
                : s.current.guesses.filter((g) => g.seat === you),
            hotSeat: s.current.hotSeat,
            missedSeat: s.current.missedSeat,
          }
        : null;

      return {
        players: s.players,
        order: s.order,
        turnSeat,
        questionNum: s.questionNum,
        totalMain: s.totalMain,
        roundNum: s.roundNum,
        phase: s.phase,
        phaseStartedAt: s.phaseStartedAt,
        phaseEndsAt: s.phaseEndsAt,
        scores: s.scores,
        streaks: s.streaks,
        lives: s.lives,
        eliminated: s.eliminated,
        lifelines: s.lifelines,
        stats: s.stats,
        pickSeat: s.pickSeat,
        pickTarget: s.pickTarget,
        pickOptions: s.pickOptions,
        wagerLocked: s.wagers.map((w) => w !== null),
        myWager: you !== null ? (s.wagers[you] ?? null) : null,
        wagersShown:
          s.phase === "wager"
            ? null
            : s.current?.isFinalWager || s.reveal?.isFinalWager
              ? s.wagers
              : null,
        current,
        reveal: s.reveal,
        places: s.places,
        you,
      };
    },

    isOver: (s) => s.places !== null,
    ranking: (s) => s.places ?? [],

    bots: {
      easy: (s, seat, rules, rng) => sabiBotAction(s, seat, rules, "easy", rng),
      medium: (s, seat, rules, rng) => sabiBotAction(s, seat, rules, "medium", rng),
      hard: (s, seat, rules, rng) => sabiBotAction(s, seat, rules, "hard", rng),
    },
  };
}

export {
  basePointsFor,
  sabiBlitz,
  sabiChain,
  sabiKnockout,
  sabiNaija,
  sabiNaijaCulture,
  streakMultiplier,
} from "./rules";
export { sabiActionSchema, sabiRulesSchema } from "./schemas";
export { evaluateChainGuess, evaluateGuess, maskAnswer, normalizeAnswer } from "./matcher";
export { SABI_LIFELINES } from "./types";
export type {
  SabiAction,
  SabiAnswerMode,
  SabiAutocorrect,
  SabiCategoryPick,
  SabiCustomQuestion,
  SabiDifficulty,
  SabiGuessLog,
  SabiLifeline,
  SabiMode,
  SabiPhase,
  SabiPublicQuestion,
  SabiQuestionItem,
  SabiQuestionKind,
  SabiQuestionMeta,
  SabiReveal,
  SabiRules,
  SabiSeatOutcome,
  SabiSeatStats,
  SabiState,
  SabiView,
} from "./types";
