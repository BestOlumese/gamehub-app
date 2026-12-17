"use client";

import { parseCard } from "@gamehub/engine/jackpot";

const MAROON = "var(--color-whot)";
const TERRACOTTA = "#9E4B18";

const WHOT_PATHS = {
  circle: "M0 -0.9a0.9 0.9 0 1 1 0 1.8a0.9 0.9 0 1 1 0 -1.8Z",
  triangle: "M0 -0.92L0.98 0.8H-0.98Z",
  cross: "M-0.2 -0.9h0.4v0.7h0.7v0.4h-0.7v0.7h-0.4v-0.7h-0.7v-0.4h0.7Z",
  square: "M-0.78 -0.78h1.56v1.56h-1.56Z",
  star: "M0 -0.92L0.265 -0.284L0.951 -0.229L0.428 0.219L0.588 0.889L0 0.53L-0.588 0.889L-0.428 0.219L-0.951 -0.229L-0.265 -0.284Z",
} as const;

const SUIT_GLYPH = { S: "♠", H: "♥", D: "♦", C: "♣" } as const;
const SUIT_NAME = { S: "Spades", H: "Hearts", D: "Diamonds", C: "Clubs" } as const;
const SHAPE_NAME = {
  circle: "Circle",
  triangle: "Triangle",
  cross: "Cross",
  square: "Square",
  star: "Star",
} as const;

export function cardAriaLabel(id: string): string {
  const c = parseCard(id);
  if (c.deck === "whot") {
    return c.wild ? "Wild Whot 20" : `${SHAPE_NAME[c.shape]} ${c.num}`;
  }
  return c.wild ? "Wild Joker" : `${c.rank} of ${SUIT_NAME[c.suit]}`;
}

export function groupLabel(group: string): string {
  if (group === "wild") return "Wild";
  if (group in SHAPE_NAME) return `${SHAPE_NAME[group as keyof typeof SHAPE_NAME]}s`;
  return `${group}s`;
}

/** Renders a crisp studio Whot Shape card OR Classic 52 playing card (60×88 aspect). */
export function CardView({
  id,
  width = 64,
  highlight = false,
  muted = false,
}: {
  id: string;
  width?: number;
  highlight?: boolean;
  muted?: boolean;
}) {
  const c = parseCard(id);
  const height = Math.round((width * 88) / 60);
  const border = c.wild ? "#E8B021" : highlight ? "#0E7A4E" : "#DDD7CA";
  const borderW = c.wild || highlight ? 2 : 1.2;

  if (c.deck === "whot") {
    return (
      <svg
        viewBox="0 0 60 88"
        width={width}
        height={height}
        aria-hidden="true"
        className={`block shrink-0 ${muted ? "opacity-55" : ""}`}
      >
        <rect
          x="1"
          y="1"
          width="58"
          height="86"
          rx="7"
          fill={c.wild ? "#FFFDF6" : "#FFFFFF"}
          stroke={border}
          strokeWidth={borderW}
        />
        {c.wild ? (
          <>
            <rect
              x="4.5"
              y="4.5"
              width="51"
              height="79"
              rx="4.5"
              fill="none"
              stroke="#E8B021"
              strokeWidth="1"
              strokeOpacity="0.65"
            />
            <text
              x="9"
              y="17"
              fontSize="12"
              fontWeight="800"
              fill={MAROON}
              style={{ fontFamily: "var(--font-display)" }}
            >
              20
            </text>
            <text
              x="51"
              y="79"
              fontSize="12"
              fontWeight="800"
              textAnchor="end"
              fill={MAROON}
              style={{ fontFamily: "var(--font-display)" }}
            >
              20
            </text>
            <text
              x="30"
              y="44"
              fontSize="12.5"
              fontWeight="800"
              textAnchor="middle"
              letterSpacing="0.5"
              fill={MAROON}
              style={{ fontFamily: "var(--font-display)" }}
            >
              WHOT
            </text>
            <text
              x="30"
              y="56"
              fontSize="7.5"
              fontWeight="800"
              textAnchor="middle"
              letterSpacing="1.2"
              fill={TERRACOTTA}
            >
              WILD
            </text>
          </>
        ) : (
          <>
            <text
              x="8.5"
              y="16"
              fontSize="12.5"
              fontWeight="800"
              textAnchor="middle"
              fill={MAROON}
              style={{ fontFamily: "var(--font-display)" }}
            >
              {c.num}
            </text>
            <path d={WHOT_PATHS[c.shape]} transform="translate(8.5 23) scale(3.2)" fill={MAROON} />
            <g transform="rotate(180 30 44)">
              <text
                x="8.5"
                y="16"
                fontSize="12.5"
                fontWeight="800"
                textAnchor="middle"
                fill={MAROON}
                style={{ fontFamily: "var(--font-display)" }}
              >
                {c.num}
              </text>
              <path
                d={WHOT_PATHS[c.shape]}
                transform="translate(8.5 23) scale(3.2)"
                fill={MAROON}
              />
            </g>
            <path d={WHOT_PATHS[c.shape]} transform="translate(30 45) scale(14.5)" fill={MAROON} />
          </>
        )}
      </svg>
    );
  }

  // Classic 52 playing cards
  if (c.wild) {
    return (
      <svg
        viewBox="0 0 60 88"
        width={width}
        height={height}
        aria-hidden="true"
        className={`block shrink-0 ${muted ? "opacity-55" : ""}`}
      >
        <rect
          x="1"
          y="1"
          width="58"
          height="86"
          rx="7"
          fill="#FFFDF6"
          stroke="#E8B021"
          strokeWidth="2"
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
        <text x="9" y="17" fontSize="12" fontWeight="800" fill={TERRACOTTA}>
          ★
        </text>
        <text x="51" y="79" fontSize="12" fontWeight="800" textAnchor="end" fill={TERRACOTTA}>
          ★
        </text>
        <path
          d="M30 27l3.2 7 7.6 0.9-5.6 5.1 1.5 7.5L30 43.8l-6.7 3.7 1.5-7.5-5.6-5.1 7.6-0.9z"
          fill="#E8B021"
        />
        <text
          x="30"
          y="60"
          fontSize="9"
          fontWeight="800"
          textAnchor="middle"
          letterSpacing="1"
          fill={TERRACOTTA}
          style={{ fontFamily: "var(--font-display)" }}
        >
          JOKER
        </text>
      </svg>
    );
  }

  const red = c.suit === "H" || c.suit === "D";
  const pipColor = red ? "#C93424" : "#171614";
  const glyph = SUIT_GLYPH[c.suit];

  return (
    <svg
      viewBox="0 0 60 88"
      width={width}
      height={height}
      aria-hidden="true"
      className={`block shrink-0 ${muted ? "opacity-55" : ""}`}
    >
      <rect
        x="1"
        y="1"
        width="58"
        height="86"
        rx="7"
        fill="#FFFFFF"
        stroke={border}
        strokeWidth={borderW}
      />
      <text
        x="9"
        y="16.5"
        fontSize="12.5"
        fontWeight="800"
        textAnchor="middle"
        fill={pipColor}
        style={{ fontFamily: "var(--font-display)" }}
      >
        {c.rank}
      </text>
      <text x="9" y="27" fontSize="10.5" textAnchor="middle" fill={pipColor}>
        {glyph}
      </text>
      <g transform="rotate(180 30 44)">
        <text
          x="9"
          y="16.5"
          fontSize="12.5"
          fontWeight="800"
          textAnchor="middle"
          fill={pipColor}
          style={{ fontFamily: "var(--font-display)" }}
        >
          {c.rank}
        </text>
        <text x="9" y="27" fontSize="10.5" textAnchor="middle" fill={pipColor}>
          {glyph}
        </text>
      </g>
      <text
        x="30"
        y="53"
        fontSize="28"
        textAnchor="middle"
        fill={pipColor}
        style={{ fontFamily: "var(--font-display)" }}
      >
        {glyph}
      </text>
    </svg>
  );
}

/** Compact warm-terracotta card back for opponent stacks & center stock counts. */
export function CardBackMini({ width = 20 }: { width?: number }) {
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
        fill={TERRACOTTA}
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
        stroke="#FDF0E7"
        strokeWidth="2"
        strokeOpacity="0.65"
      />
      <path d="M30 28l11 16-11 16-11-16z" fill="#FDF0E7" fillOpacity="0.85" />
    </svg>
  );
}
