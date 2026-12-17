"use client";

import { isPowerRank, parseScumCard } from "@gamehub/engine/scum";

const SUIT_GLYPH = { C: "♣", D: "♦", H: "♥", S: "♠" } as const;
const SUIT_NAME = { C: "Clubs", D: "Diamonds", H: "Hearts", S: "Spades" } as const;

export function scumCardAria(id: string): string {
  const c = parseScumCard(id);
  if (c.joker) return "Joker";
  return `${c.label} of ${SUIT_NAME[c.suit]}`;
}

export function suitGlyphs(sig: string): string {
  return [...sig].map((ch) => SUIT_GLYPH[ch as keyof typeof SUIT_GLYPH] ?? ch).join("");
}

/** Crisp studio playing card (60×88) with optional gold power-card highlight. */
export function ScumCardView({
  id,
  width = 56,
  selected = false,
  revolution = false,
  eightClear = false,
  muted = false,
}: {
  id: string;
  width?: number;
  selected?: boolean;
  revolution?: boolean;
  eightClear?: boolean;
  muted?: boolean;
}) {
  const c = parseScumCard(id);
  const height = Math.round((width * 88) / 60);
  const power = isPowerRank(c.rank, revolution, eightClear);
  const stroke = selected ? "#0A7B4C" : power ? "#D4960E" : "#D8DCE3";
  const strokeW = selected ? 2.4 : power ? 1.8 : 1.2;

  if (c.joker) {
    return (
      <svg
        viewBox="0 0 60 88"
        width={width}
        height={height}
        aria-hidden="true"
        className={`block shrink-0 ${muted ? "opacity-45" : ""}`}
      >
        <rect
          x="1"
          y="1"
          width="58"
          height="86"
          rx="7"
          fill="#FFFDF5"
          stroke={stroke}
          strokeWidth={strokeW}
        />
        <rect
          x="4.5"
          y="4.5"
          width="51"
          height="79"
          rx="4.5"
          fill="none"
          stroke="#E8B021"
          strokeWidth="1"
          strokeOpacity="0.6"
        />
        <text x="9" y="16" fontSize="11" fontWeight="800" fill="#9E620A">
          ★
        </text>
        <text x="51" y="80" fontSize="11" fontWeight="800" textAnchor="end" fill="#9E620A">
          ★
        </text>
        <path
          d="M17 47l3-14 6 6 4-8 4 8 6-6 3 14z"
          fill="#E8B021"
          stroke="#9E620A"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <text
          x="30"
          y="62"
          fontSize="8.5"
          fontWeight="800"
          textAnchor="middle"
          letterSpacing="1"
          fill="#27303F"
          style={{ fontFamily: "var(--font-display)" }}
        >
          JOKER
        </text>
      </svg>
    );
  }

  const red = c.suit === "H" || c.suit === "D";
  const pip = red ? "#C93424" : "#171614";
  const glyph = SUIT_GLYPH[c.suit];

  return (
    <svg
      viewBox="0 0 60 88"
      width={width}
      height={height}
      aria-hidden="true"
      className={`block shrink-0 ${muted ? "opacity-45" : ""}`}
    >
      <rect
        x="1"
        y="1"
        width="58"
        height="86"
        rx="7"
        fill={power ? "#FFFDF7" : "#FFFFFF"}
        stroke={stroke}
        strokeWidth={strokeW}
      />
      <text
        x="9"
        y="16.5"
        fontSize={c.label === "10" ? "11" : "12.5"}
        fontWeight="800"
        textAnchor="middle"
        fill={pip}
        style={{ fontFamily: "var(--font-display)" }}
      >
        {c.label}
      </text>
      <text x="9" y="27" fontSize="10.5" textAnchor="middle" fill={pip}>
        {glyph}
      </text>
      {power ? <circle cx="49" cy="12" r="3" fill="#E8B021" /> : null}
      <g transform="rotate(180 30 44)">
        <text
          x="9"
          y="16.5"
          fontSize={c.label === "10" ? "11" : "12.5"}
          fontWeight="800"
          textAnchor="middle"
          fill={pip}
          style={{ fontFamily: "var(--font-display)" }}
        >
          {c.label}
        </text>
        <text x="9" y="27" fontSize="10.5" textAnchor="middle" fill={pip}>
          {glyph}
        </text>
      </g>
      <text
        x="30"
        y="53"
        fontSize="27"
        textAnchor="middle"
        fill={pip}
        style={{ fontFamily: "var(--font-display)" }}
      >
        {glyph}
      </text>
    </svg>
  );
}

/** Compact Royal Obsidian card back with golden crown for opponent card counts. */
export function ScumCardBackMini({ width = 14 }: { width?: number }) {
  const height = Math.round((width * 88) / 60);
  return (
    <svg
      viewBox="0 0 60 88"
      width={width}
      height={height}
      aria-hidden="true"
      className="block shrink-0"
    >
      <rect
        x="1"
        y="1"
        width="58"
        height="86"
        rx="8"
        fill="#27303F"
        stroke="#FFFFFF"
        strokeWidth="2.5"
      />
      <rect
        x="8"
        y="8"
        width="44"
        height="72"
        rx="4"
        fill="none"
        stroke="#E8B021"
        strokeWidth="2"
        strokeOpacity="0.6"
      />
      <path d="M18 52l3-15 6 7 3-8 3 8 6-7 3 15z" fill="#E8B021" />
    </svg>
  );
}
