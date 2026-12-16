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
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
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

/** Six cube faces with slightly varied directional ivory shading for crisp sculpted 3D depth. */
const FACES: ReadonlyArray<{ n: number; transform: string; shade: string }> = [
  {
    n: 1,
    transform: "rotateY(0deg) translateZ(var(--die-half))",
    shade: "linear-gradient(145deg, #ffffff 0%, #f4f7f5 100%)",
  },
  {
    n: 6,
    transform: "rotateY(180deg) translateZ(var(--die-half))",
    shade: "linear-gradient(145deg, #fafcfb 0%, #edf2ee 100%)",
  },
  {
    n: 2,
    transform: "rotateY(90deg) translateZ(var(--die-half))",
    shade: "linear-gradient(145deg, #f3f7f4 0%, #e4ebe6 100%)",
  },
  {
    n: 5,
    transform: "rotateY(-90deg) translateZ(var(--die-half))",
    shade: "linear-gradient(145deg, #f6f9f7 0%, #e7eee9 100%)",
  },
  {
    n: 3,
    transform: "rotateX(90deg) translateZ(var(--die-half))",
    shade: "linear-gradient(145deg, #ffffff 0%, #eef3ef 100%)",
  },
  {
    n: 4,
    transform: "rotateX(-90deg) translateZ(var(--die-half))",
    shade: "linear-gradient(145deg, #edf2ee 0%, #dce5df 100%)",
  },
];

type Props = {
  value: number | null;
  /** Increments on every roll to trigger a fresh 3D tumble + scatter bounce. */
  rollKey: number;
  /** True only while the active roll toss is playing (avoids phantom replay on remount). */
  rolling?: boolean;
  colour: string;
  /** Die index (0 or 1) so the pair scatters and tumbles on opposing axes. */
  index?: number;
};

/**
 * Sculpted pure-CSS 3D 6-sided die cube lifted cleanly above the board plane (translateZ) so it
 * participates in the board's shared 3D perspective without ever clipping or vanishing in 2.5D.
 */
export function Die3D({ value, rollKey, rolling = false, colour, index = 0 }: Props) {
  const face = value ?? 1;
  const [rx, ry] = REST[face] ?? [0, 0];
  const spinsX = rollKey * (index === 0 ? 720 : 360);
  const spinsY = rollKey * (index === 0 ? 360 : 720);
  const cubeTransform = `rotateX(${rx + spinsX}deg) rotateY(${ry + spinsY}deg)`;
  const tossClass = rolling
    ? rollKey % 2 === 1
      ? "plots-die-toss-a"
      : "plots-die-toss-b"
    : "plots-die-rest";
  const shadowClass = rolling
    ? rollKey % 2 === 1
      ? "plots-die-shadow-a"
      : "plots-die-shadow-b"
    : "";

  return (
    <span
      className="plots-preserve relative inline-flex flex-col items-center"
      role="img"
      aria-label={value ? `Die shows ${value}` : "Die"}
      style={
        {
          "--die-size": "clamp(30px, 7.6cqw, 40px)",
          "--die-half": "calc(var(--die-size) / 2)",
          "--toss-dx": index === 0 ? "-10px" : "10px",
        } as CSSProperties
      }
    >
      {/* Ground shadow stays flat on the dice tray surface (Z = 1px) */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-0.5 h-2 w-[82%] rounded-full bg-[#101814]/25 blur-[2px] ${shadowClass}`}
        style={{ transform: "translateZ(1px)" }}
      />
      {/* Sculpted 3D cube sits strictly above the tray plane (Z >= 0.94 * size) */}
      <span
        className={`block ${tossClass}`}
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
              className="absolute inset-0 block rounded-[22%] border-[1.5px]"
              style={{
                background: f.shade,
                borderColor: f.n === face ? colour : "rgb(16 24 20 / 0.16)",
                transform: f.transform,
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                boxShadow:
                  "inset 0 1.5px 1.5px rgb(255 255 255 / 0.9), inset 0 -2px 3px rgb(16 24 20 / 0.14)",
              }}
            >
              <svg viewBox="0 0 100 100" className="block size-full">
                {(PIPS[f.n] ?? []).map(([x, y]) => (
                  <g key={`${x}-${y}`}>
                    <circle cx={x} cy={y + 2.5} r="10.2" fill="rgb(255 255 255 / 0.72)" />
                    <circle cx={x} cy={y} r="9.8" fill={f.n === 1 ? colour : "#101814"} />
                  </g>
                ))}
              </svg>
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}
