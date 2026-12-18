"use client";

import type { MoleTask, MoleTaskStyle } from "@gamehub/engine/mole";
import { Button } from "@gamehub/ui/forms/button";
import { Dialog } from "@gamehub/ui/overlays/dialog";
import { Check, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

type Props = {
  task: MoleTask;
  styleMode: MoleTaskStyle;
  onComplete: (taskId: string) => void;
  onClose: () => void;
};

/** 1. NEPA Fuse Box: flip breakers 1 → 2 → 3 → 4 in order. */
function FusePuzzle({ onDone }: { onDone: () => void }) {
  const [order] = useState(() => [3, 1, 4, 2]);
  const [nextNum, setNextNum] = useState(1);

  function flip(n: number) {
    if (n !== nextNum) {
      setNextNum(1);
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
      <p className="text-sm text-ink-2">
        Flip the breakers in order: <strong className="text-ink">1 → 2 → 3 → 4</strong>.
      </p>
      <div className="grid grid-cols-4 gap-2.5">
        {order.map((n) => {
          const flipped = n < nextNum;
          return (
            <button
              key={n}
              type="button"
              onClick={() => flip(n)}
              className={`flex h-20 flex-col items-center justify-center gap-1.5 rounded-card border-2 font-display text-xl font-extrabold transition-all active:scale-95 ${
                flipped
                  ? "border-brand bg-brand-soft text-brand-strong"
                  : "border-line bg-surface-2 text-ink hover:border-line-edge"
              }`}
            >
              <span>{n}</span>
              <span
                className={`h-2 w-7 rounded-full ${flipped ? "bg-brand" : "bg-ink-3/40"}`}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** 2. Match Coloured Wires: tap left colour, then matching right colour. */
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

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-2">
        Tap a colour on the left, then tap its matching socket on the right.
      </p>
      <div className="grid grid-cols-2 gap-6">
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
                className={`flex h-12 w-full items-center justify-between rounded-control border-2 px-3.5 text-sm font-extrabold transition-all ${
                  done
                    ? "border-brand bg-brand-soft text-brand-strong opacity-75"
                    : active
                      ? "scale-[1.03] border-ink bg-surface shadow-md"
                      : "border-line bg-surface hover:border-line-edge"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="size-4 rounded-full" style={{ backgroundColor: w.hex }} />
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
                className={`flex h-12 w-full items-center justify-between rounded-control border-2 px-3.5 text-sm font-extrabold transition-all disabled:opacity-60 ${
                  done
                    ? "border-brand bg-brand-soft text-brand-strong"
                    : "border-dashed border-line-edge bg-paper hover:border-ink"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="size-4 rounded-full" style={{ backgroundColor: w.hex }} />
                  {w.label}
                </span>
                {done ? <Check size={15} aria-hidden="true" /> : null}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** 3. Generator Fuel Gauge: hold to pump into the 65%–92% green zone and release. */
function FuelPuzzle({ onDone }: { onDone: () => void }) {
  const [level, setLevel] = useState(0);
  const [holding, setHolding] = useState(false);
  const [hint, setHint] = useState("Hold the pump button and release inside the green zone.");

  useEffect(() => {
    if (!holding) return;
    const id = setInterval(() => {
      setLevel((v) => {
        const next = v + 3.5;
        if (next >= 100) {
          setHolding(false);
          setHint("Overflowed! Hold again and stop inside the green band.");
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
      setHint(level < 65 ? "Too low — pump a little longer!" : "Slightly over — try again!");
      setLevel(0);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-2">{hint}</p>
      <div className="relative h-8 w-full overflow-hidden rounded-full border border-line bg-surface-2">
        {/* Green sweet-spot target band (65%–92%) */}
        <div
          className="absolute inset-y-0 bg-brand/25 border-x-2 border-brand"
          style={{ left: "65%", width: "27%" }}
        />
        <div
          className="h-full bg-brand transition-[width] duration-75"
          style={{ width: `${level}%` }}
        />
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
        {holding ? `Pumping… ${Math.round(level)}%` : "Hold to pump fuel"}
      </Button>
    </div>
  );
}

/** 4. Estate Gate Pass Swipe: drag slider smoothly to 100%. */
function PassPuzzle({ onDone }: { onDone: () => void }) {
  const [val, setVal] = useState(0);
  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-2">Slide the estate pass all the way across the reader.</p>
      <div className="rounded-card border border-line bg-paper p-4">
        <input
          type="range"
          min={0}
          max={100}
          value={val}
          aria-label="Swipe estate pass"
          onChange={(e) => {
            const n = Number(e.target.value);
            setVal(n);
            if (n >= 96) onDone();
          }}
          className="h-3 w-full cursor-pointer accent-brand"
        />
        <div className="mt-2 flex justify-between text-xs font-bold text-ink-2">
          <span>INSERT PASS</span>
          <span className="text-brand-strong">{val}%</span>
          <span>UNLOCKED</span>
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

  function press(digit: string) {
    const next = typed + digit;
    if (!code.startsWith(next)) {
      setTyped("");
      return;
    }
    setTyped(next);
    if (next === code) onDone();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 rounded-control border border-accent/40 bg-accent-soft px-4 py-2.5">
        <span className="text-xs font-bold text-ink-2 uppercase">Sticky note code</span>
        <span className="font-display text-xl font-extrabold tracking-[0.25em] text-ink tabular-nums">
          {code}
        </span>
      </div>
      <div className="rounded-control border border-line bg-surface-2 px-4 py-2 text-center font-display text-lg font-extrabold tracking-[0.35em] text-brand-strong tabular-nums">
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

/** Visual Task & Hold Task interactive bar (3 quick taps or 3 s hold). */
function HoldOrVisualPuzzle({ isVisual, onDone }: { isVisual: boolean; onDone: () => void }) {
  const [pct, setPct] = useState(0);
  const [holding, setHolding] = useState(false);

  useEffect(() => {
    if (!holding) return;
    const id = setInterval(() => {
      setPct((v) => {
        const next = Math.min(100, v + 5);
        if (next >= 100) {
          setHolding(false);
          onDone();
        }
        return next;
      });
    }, 90);
    return () => clearInterval(id);
  }, [holding, onDone]);

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-2">
        {isVisual
          ? "Hold to run this visual task — anyone standing in the room will see live proof you're innocent!"
          : "Hold the button until the progress bar fills to 100%."}
      </p>
      <div className="h-4 w-full overflow-hidden rounded-full bg-surface-2">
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
            ? "Hold to activate visual task"
            : "Hold to complete"}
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
      description="Complete this task to raise the team bar"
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
