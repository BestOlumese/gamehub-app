"use client";

import type { MoleTask, MoleTaskStyle } from "@gamehub/engine/mole";
import { Button } from "@gamehub/ui/forms/button";
import { Dialog } from "@gamehub/ui/overlays/dialog";
import { Check, CreditCard, Flame, KeyRound, Sparkles, Zap } from "lucide-react";
import { useEffect, useState } from "react";

type Props = {
  task: MoleTask;
  styleMode: MoleTaskStyle;
  onComplete: (taskId: string) => void;
  onClose: () => void;
};

/** 1. NEPA Fuse Box: tactile breaker switches with live red/green LEDs (flip 1 → 2 → 3 → 4). */
function FusePuzzle({ onDone }: { onDone: () => void }) {
  const [order] = useState(() => [3, 1, 4, 2]);
  const [nextNum, setNextNum] = useState(1);
  const [misclick, setMisclick] = useState(false);

  function flip(n: number) {
    if (n !== nextNum) {
      setNextNum(1);
      setMisclick(true);
      setTimeout(() => setMisclick(false), 380);
      return;
    }
    if (n === 4) {
      setNextNum(5);
      onDone();
    } else {
      setNextNum(n + 1);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-control border border-line bg-paper px-3 py-2 text-xs">
        <span className="flex items-center gap-1.5 font-bold text-ink">
          <Zap size={14} className="text-accent" aria-hidden="true" />
          Flip switches in order: <strong className="text-brand-strong">1 → 2 → 3 → 4</strong>
        </span>
        <span className="font-extrabold text-ink-2 tabular-nums">{nextNum - 1}/4</span>
      </div>
      <div
        className={`grid grid-cols-4 gap-2.5 rounded-card border-2 border-line-edge bg-surface-2 p-3 ${
          misclick ? "animate-shake border-danger" : ""
        }`}
      >
        {order.map((n) => {
          const flipped = n < nextNum;
          return (
            <button
              key={n}
              type="button"
              onClick={() => flip(n)}
              className={`flex h-24 flex-col items-center justify-between rounded-control border-2 p-2.5 transition-all active:scale-95 ${
                flipped
                  ? "border-brand bg-brand-soft text-brand-strong shadow-inner"
                  : "border-line-edge bg-surface text-ink shadow-sm hover:border-ink"
              }`}
            >
              <span
                className={`size-2.5 rounded-full ${flipped ? "bg-brand" : "bg-danger/70"}`}
                aria-hidden="true"
              />
              <span className="font-display text-2xl font-extrabold tabular-nums">{n}</span>
              <span
                className={`h-2.5 w-8 rounded-full transition-transform ${
                  flipped ? "bg-brand" : "bg-ink-3/50"
                }`}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** 2. Match Coloured Wires: live SVG cables snap across sockets as you match them! */
const WIRE_COLORS = [
  { id: "red", label: "Red", hex: "#D9473A" },
  { id: "amber", label: "Gold", hex: "#D99210" },
  { id: "blue", label: "Blue", hex: "#2563EB" },
] as const;

function WiresPuzzle({ onDone }: { onDone: () => void }) {
  const [rightOrder] = useState(() => [WIRE_COLORS[2], WIRE_COLORS[0], WIRE_COLORS[1]]);
  const [picked, setPicked] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);

  function pickRight(id: string) {
    if (!picked || matched.includes(id)) return;
    if (picked === id) {
      const next = [...matched, id];
      setMatched(next);
      setPicked(null);
      if (next.length === 3) onDone();
    } else {
      setPicked(null);
    }
  }

  const rowY = [26, 84, 142];

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-2">
        Tap a coloured plug on the left, then tap its matching socket on the right.
      </p>
      <div className="relative rounded-card border border-line bg-surface-2 p-3">
        {/* Live connected SVG wire cables across the middle gutter */}
        <svg
          viewBox="0 0 100 168"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-3 left-[44%] h-[calc(100%-24px)] w-[12%]"
        >
          {WIRE_COLORS.map((w, li) => {
            if (!matched.includes(w.id)) return null;
            const ri = rightOrder.findIndex((r) => r.id === w.id);
            const y1 = rowY[li] ?? 26;
            const y2 = rowY[ri] ?? 26;
            return (
              <path
                key={w.id}
                d={`M0 ${y1} C 45 ${y1}, 55 ${y2}, 100 ${y2}`}
                stroke={w.hex}
                strokeWidth="7"
                strokeLinecap="round"
                fill="none"
              />
            );
          })}
        </svg>

        <div className="grid grid-cols-2 gap-8">
          <div className="space-y-2.5">
            {WIRE_COLORS.map((w) => {
              const done = matched.includes(w.id);
              const active = picked === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  disabled={done}
                  onClick={() => setPicked(w.id)}
                  className={`flex h-12 w-full items-center justify-between rounded-control border-2 px-3 text-sm font-extrabold transition-all ${
                    done
                      ? "border-brand bg-brand-soft text-brand-strong"
                      : active
                        ? "scale-[1.03] border-ink bg-surface shadow-md"
                        : "border-line bg-surface hover:border-line-edge"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="size-4 rounded-full shadow-xs"
                      style={{ backgroundColor: w.hex }}
                    />
                    {w.label}
                  </span>
                  {done ? <Check size={15} aria-hidden="true" /> : null}
                </button>
              );
            })}
          </div>
          <div className="space-y-2.5">
            {rightOrder.map((w) => {
              const done = matched.includes(w.id);
              return (
                <button
                  key={w.id}
                  type="button"
                  disabled={done || !picked}
                  onClick={() => pickRight(w.id)}
                  className={`flex h-12 w-full items-center justify-between rounded-control border-2 px-3 text-sm font-extrabold transition-all disabled:opacity-60 ${
                    done
                      ? "border-brand bg-brand-soft text-brand-strong"
                      : "border-dashed border-line-edge bg-surface hover:border-ink"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="size-4 rounded-full shadow-xs"
                      style={{ backgroundColor: w.hex }}
                    />
                    {w.label}
                  </span>
                  {done ? <Check size={15} aria-hidden="true" /> : null}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/** 3. Generator Fuel Gauge: hold to fill diesel into the 65%–92% green band and release. */
function FuelPuzzle({ onDone }: { onDone: () => void }) {
  const [level, setLevel] = useState(0);
  const [holding, setHolding] = useState(false);
  const [hint, setHint] = useState("Hold to pump diesel, then release inside the green zone.");

  useEffect(() => {
    if (!holding) return;
    const id = setInterval(() => {
      setLevel((v) => {
        const next = v + 3.5;
        if (next >= 100) {
          setHolding(false);
          setHint("Overflowed! Hold again and release inside the green target band.");
          return 0;
        }
        return next;
      });
    }, 55);
    return () => clearInterval(id);
  }, [holding]);

  function stopPump() {
    if (!holding) return;
    setHolding(false);
    if (level >= 65 && level <= 92) {
      onDone();
    } else {
      setHint(level < 65 ? "Too low — pump a little longer!" : "Slightly over — release earlier!");
      setLevel(0);
    }
  }

  const inZone = level >= 65 && level <= 92;

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-2">{hint}</p>
      <div className="space-y-2 rounded-card border border-line bg-paper p-3.5">
        <div className="flex items-center justify-between text-xs font-extrabold">
          <span className="flex items-center gap-1.5 text-ink">
            <Flame size={14} className="text-accent" aria-hidden="true" /> Diesel Tank
          </span>
          <span className={`tabular-nums ${inZone ? "text-brand-strong" : "text-ink-2"}`}>
            {Math.round(level)}% {inZone ? "· RELEASE!" : ""}
          </span>
        </div>
        <div className="relative h-9 w-full overflow-hidden rounded-full border-2 border-line-edge bg-surface-2">
          <div
            className="absolute inset-y-0 border-x-2 border-brand bg-brand/25"
            style={{ left: "65%", width: "27%" }}
          />
          <div
            className={`h-full transition-[width] duration-75 ${inZone ? "bg-brand" : "bg-accent"}`}
            style={{ width: `${level}%` }}
          />
        </div>
      </div>
      <Button
        block
        size="lg"
        onPointerDown={() => setHolding(true)}
        onPointerUp={stopPump}
        onPointerLeave={stopPump}
        onKeyDown={(e) => {
          if (e.key === " " || e.key === "Enter") setHolding(true);
        }}
        onKeyUp={(e) => {
          if (e.key === " " || e.key === "Enter") stopPump();
        }}
      >
        {holding ? `Pumping diesel… ${Math.round(level)}%` : "Hold to pump fuel"}
      </Button>
    </div>
  );
}

/** 4. Estate Gate Pass Swipe: drag pass smoothly to 100%. */
function PassPuzzle({ onDone }: { onDone: () => void }) {
  const [val, setVal] = useState(0);
  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-2">
        Drag the estate access card all the way across the scanner.
      </p>
      <div className="space-y-3 rounded-card border-2 border-line bg-paper p-4">
        <div className="flex items-center justify-between rounded-control bg-brand px-3.5 py-2.5 text-white">
          <span className="flex items-center gap-2 text-xs font-extrabold tracking-wide uppercase">
            <CreditCard size={16} aria-hidden="true" /> Estate Pass
          </span>
          <span className="font-mono text-xs font-bold tabular-nums">{val}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={val}
          aria-label="Swipe estate pass"
          onChange={(e) => {
            const n = Number(e.target.value);
            setVal(n);
            if (n >= 95) onDone();
          }}
          className="h-3.5 w-full cursor-pointer accent-brand"
        />
        <div className="flex justify-between text-[11px] font-bold text-ink-2">
          <span>INSERT</span>
          <span>SWIPE RIGHT →</span>
          <span className="text-brand-strong">GRANTED</span>
        </div>
      </div>
    </div>
  );
}

/** 5. Sticky-Note Keypad: tap the 4 digits shown on the note. */
function KeypadPuzzle({ seed, onDone }: { seed: string; onDone: () => void }) {
  const code = (() => {
    let h = 0;
    for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 10000;
    return [
      1 + (h % 9),
      1 + (Math.floor(h / 9) % 9),
      1 + (Math.floor(h / 81) % 9),
      1 + (Math.floor(h / 729) % 9),
    ].join("");
  })();
  const [typed, setTyped] = useState("");
  const [wrong, setWrong] = useState(false);

  function press(digit: string) {
    const next = typed + digit;
    if (!code.startsWith(next)) {
      setTyped("");
      setWrong(true);
      setTimeout(() => setWrong(false), 350);
      return;
    }
    setTyped(next);
    if (next === code) onDone();
  }

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between gap-3 rounded-control border border-accent/50 bg-accent-soft px-4 py-2.5">
        <span className="flex items-center gap-1.5 text-xs font-bold text-ink-2 uppercase">
          <KeyRound size={14} className="text-ink" aria-hidden="true" /> Gate note
        </span>
        <span className="font-display text-xl font-extrabold tracking-[0.25em] text-ink tabular-nums">
          {code}
        </span>
      </div>
      <div
        className={`rounded-control border-2 px-4 py-2.5 text-center font-display text-xl font-extrabold tracking-[0.35em] tabular-nums ${
          wrong
            ? "animate-shake border-danger bg-danger-soft text-danger"
            : "border-line bg-surface-2 text-brand-strong"
        }`}
      >
        {typed.padEnd(4, "•")}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <Button key={d} variant="secondary" size="md" onClick={() => press(d)}>
            {d}
          </Button>
        ))}
      </div>
    </div>
  );
}

/** Visual Task & Hold Task interactive bar. */
function HoldOrVisualPuzzle({ isVisual, onDone }: { isVisual: boolean; onDone: () => void }) {
  const [pct, setPct] = useState(0);
  const [holding, setHolding] = useState(false);

  useEffect(() => {
    if (!holding) return;
    const id = setInterval(() => {
      setPct((v) => {
        const next = Math.min(100, v + 6);
        if (next >= 100) {
          setHolding(false);
          onDone();
        }
        return next;
      });
    }, 85);
    return () => clearInterval(id);
  }, [holding, onDone]);

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-2">
        {isVisual
          ? "Hold until 100% — anyone standing in the room will see a live ★ CLEAR! burst proving you're innocent!"
          : "Hold the button until the progress bar fills to 100%."}
      </p>
      <div className="h-5 w-full overflow-hidden rounded-full border border-line bg-surface-2">
        <div
          className="h-full bg-brand transition-[width] duration-75"
          style={{ width: `${pct}%` }}
        />
      </div>
      <Button
        block
        size="lg"
        onPointerDown={() => setHolding(true)}
        onPointerUp={() => setHolding(false)}
        onPointerLeave={() => setHolding(false)}
      >
        <Sparkles size={16} aria-hidden="true" />
        {holding
          ? `Working… ${pct}%`
          : isVisual
            ? "Hold to run visual proof"
            : "Hold to finish task"}
      </Button>
    </div>
  );
}

/** Modal hosting the active micro-puzzle (or hold task) for a Resident's current room. */
export function TaskModal({ task, styleMode, onComplete, onClose }: Props) {
  const finish = () => {
    onComplete(task.id);
    onClose();
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={task.label}
      description="Finish this quick 3-second task to raise the team progress bar"
    >
      {styleMode === "hold" ? (
        <HoldOrVisualPuzzle isVisual={task.kind === "visual"} onDone={finish} />
      ) : task.kind === "fuse" ? (
        <FusePuzzle onDone={finish} />
      ) : task.kind === "wires" ? (
        <WiresPuzzle onDone={finish} />
      ) : task.kind === "fuel" ? (
        <FuelPuzzle onDone={finish} />
      ) : task.kind === "pass" ? (
        <PassPuzzle onDone={finish} />
      ) : task.kind === "keypad" ? (
        <KeypadPuzzle seed={task.id} onDone={finish} />
      ) : (
        <HoldOrVisualPuzzle isVisual onDone={finish} />
      )}
    </Dialog>
  );
}
