"use client";

import type { CSSProperties } from "react";

const PIPS: Record<number, ReadonlyArray<readonly [number, number]>> = {
  1: [[50, 50]],
  2: [
    [27, 27],
    [73, 73],
  ],
  3: [
    [27, 27],
    [50, 50],
    [73, 73],
  ],
  4: [
    [27, 27],
    [73, 27],
    [27, 73],
    [73, 73],
  ],
  5: [
    [27, 27],
    [73, 27],
    [50, 50],
    [27, 73],
    [73, 73],
  ],
  6: [
    [27, 24],
    [73, 24],
    [27, 50],
    [73, 50],
    [27, 76],
    [73, 76],
  ],
};

/** Resting cube rotation that brings face `n` (1–6) directly to the front. */
const REST: Record<number, readonly [number, number]> = {
  1: [0, 0],
  2: [0, -90],
  3: [-90, 0],
  4: [90, 0],
  5: [0, 90],
  6: [0, 180],
};

const FACES: ReadonlyArray<{ n: number; transform: string }> = [
  { n: 1, transform: "rotateY(0deg) translateZ(var(--die-half))" },
  { n: 6, transform: "rotateY(180deg) translateZ(var(--die-half))" },
  { n: 2, transform: "rotateY(90deg) translateZ(var(--die-half))" },
  { n: 5, transform: "rotateY(-90deg) translateZ(var(--die-half))" },
  { n: 3, transform: "rotateX(90deg) translateZ(var(--die-half))" },
  { n: 4, transform: "rotateX(-90deg) translateZ(var(--die-half))" },
];

type Props = {
  value: number | null;
  /** Increments on every roll to trigger a fresh 3D tumble + bounce. */
  rollKey: number;
  /** True only while the active roll bounce is playing (avoids replay on remount). */
  rolling?: boolean;
  colour: string;
  /** Die index (0 or 1) so the pair tumbles on slightly different axes. */
  index?: number;
};

/** Pure CSS 3D 6-sided die cube with ground shadow and toss bounce (zero libraries). */
export function Die3D({ value, rollKey, rolling = false, colour, index = 0 }: Props) {
  const face = value ?? 1;
  const [rx, ry] = REST[face] ?? [0, 0];
  // Add full 360° revolutions per rollKey so CSS smoothly spins through real faces and lands on `face`.
  const spinsX = rollKey * (index === 0 ? 720 : 360);
  const spinsY = rollKey * (index === 0 ? 360 : 720);
  const cubeTransform = `rotateX(${rx + spinsX}deg) rotateY(${ry + spinsY}deg)`;
  const bounceClass = rolling
    ? rollKey % 2 === 1
      ? "plots-die-bounce-a"
      : "plots-die-bounce-b"
    : "";
  const shadowClass = rolling
    ? rollKey % 2 === 1
      ? "plots-die-shadow-a"
      : "plots-die-shadow-b"
    : "";

  return (
    <span
      className="relative inline-flex flex-col items-center"
      role="img"
      aria-label={value ? `Die shows ${value}` : "Die"}
      style={
        {
          "--die-size": "clamp(30px, 7.6cqw, 40px)",
          "--die-half": "calc(var(--die-size) / 2)",
          perspective: "260px",
        } as CSSProperties
      }
    >
      <span
        className={`block ${bounceClass}`}
        style={{ width: "var(--die-size)", height: "var(--die-size)" }}
      >
        <span
          className="relative block size-full transition-transform duration-[680ms] ease-[cubic-bezier(0.2,0.86,0.28,1)] motion-reduce:transition-none"
          style={{
            transformStyle: "preserve-3d",
            transform: cubeTransform,
          }}
        >
          {FACES.map((f) => (
            <span
              key={f.n}
              aria-hidden="true"
              className="absolute inset-0 block rounded-[20%] border-[1.5px] bg-[#fffefb]"
              style={{
                borderColor: colour,
                transform: f.transform,
                backfaceVisibility: "hidden",
                boxShadow: "inset 0 0 6px rgb(16 20 24 / 0.09)",
              }}
            >
              <svg viewBox="0 0 100 100" className="block size-full">
                {(PIPS[f.n] ?? []).map(([x, y]) => (
                  <circle
                    key={`${x}-${y}`}
                    cx={x}
                    cy={y}
                    r="10"
                    fill={f.n === 1 ? colour : "#101418"}
                  />
                ))}
              </svg>
            </span>
          ))}
        </span>
      </span>
      <span
        aria-hidden="true"
        className={`mt-1 block h-1.5 w-[78%] rounded-full bg-ink/20 blur-[1.5px] ${shadowClass}`}
      />
    </span>
  );
}
