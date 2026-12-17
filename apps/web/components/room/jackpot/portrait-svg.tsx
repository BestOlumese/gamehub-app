"use client";

import type { JackpotSignalId } from "@gamehub/engine/jackpot";

type Look = {
  skin: string;
  shade: string;
  hair: string;
  style: "fade" | "locs" | "afro" | "braids" | "low" | "wrap" | "bun" | "waves";
  defaultGlasses?: boolean;
};

const DEFAULT_LOOK: Look = {
  skin: "#8D5524",
  shade: "#6E3F19",
  hair: "#1B1715",
  style: "fade",
};

const LOOKS: readonly Look[] = [
  DEFAULT_LOOK,
  { skin: "#B97A4B", shade: "#945D34", hair: "#1E1815", style: "braids", defaultGlasses: true },
  { skin: "#6B3E26", shade: "#4E2B19", hair: "#171412", style: "afro" },
  { skin: "#C68642", shade: "#9E662C", hair: "#221A16", style: "wrap" },
  { skin: "#7A4928", shade: "#5A331A", hair: "#1B1715", style: "locs" },
  { skin: "#A66A3E", shade: "#824F2B", hair: "#1C1714", style: "bun", defaultGlasses: true },
  { skin: "#5C331C", shade: "#3E2111", hair: "#151210", style: "waves" },
  { skin: "#B07246", shade: "#8B542E", hair: "#1A1512", style: "low" },
];

type Props = {
  seat: number;
  pairColor: string;
  activeSignal?: JackpotSignalId | null;
  idleFidgets?: boolean;
  size?: number;
};

/**
 * Pure-SVG studio portrait that performs all 7 Avatar Micro-Tells + card-fidget cues
 * with zero image assets and zero layout shift.
 */
export function PortraitSvg({
  seat,
  pairColor,
  activeSignal = null,
  idleFidgets = false,
  size = 54,
}: Props) {
  const look = LOOKS[seat % LOOKS.length] ?? DEFAULT_LOOK;
  const isWink = activeSignal === "wink";
  const isBlink = activeSignal === "double_blink";
  const isNod = activeSignal === "nod_twice";
  const isSip = activeSignal === "sip_drink";
  const isCough = activeSignal === "cough";
  const isEar = activeSignal === "scratch_ear";
  const isGlasses = activeSignal === "adjust_glasses";
  const isFidget =
    activeSignal === "fan_hand" ||
    activeSignal === "tap_table" ||
    activeSignal === "double_tap_card";

  const showGlasses = !!look.defaultGlasses || isGlasses;
  const idleClass = !activeSignal && idleFidgets ? "jp-idle-blink" : "";
  const idleDelay = `${((seat * 1.73) % 5.5).toFixed(2)}s`;

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
      className="block shrink-0 overflow-visible"
    >
      {/* Clean studio circular badge backdrop */}
      <circle cx="32" cy="32" r="30" fill="#FAF8F3" stroke={pairColor} strokeWidth="2.5" />

      <g className={isNod ? "jp-nod" : isCough ? "jp-cough" : ""}>
        {/* Shoulders / shirt in pair colour */}
        <path d="M12 58c2-11 10-16 20-16s18 5 20 16" fill={pairColor} />
        <path
          d="M26 42l6 6 6-6"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.6"
          strokeWidth="1.8"
        />

        {/* Neck */}
        <rect x="27" y="36" width="10" height="8" rx="3" fill={look.shade} />

        {/* Ears */}
        <circle cx="17.5" cy="29" r="3.4" fill={look.shade} />
        <circle cx="46.5" cy="29" r="3.4" fill={look.shade} className={isEar ? "jp-ear" : ""} />

        {/* Hair behind head for afro/locs/braids/bun */}
        {look.style === "afro" ? (
          <circle cx="32" cy="22" r="18.5" fill={look.hair} />
        ) : look.style === "braids" ? (
          <g fill={look.hair}>
            <rect x="14" y="18" width="6" height="24" rx="3" />
            <rect x="44" y="18" width="6" height="24" rx="3" />
            <circle cx="32" cy="20" r="16" />
          </g>
        ) : look.style === "locs" ? (
          <g fill={look.hair}>
            <rect x="15" y="19" width="4.5" height="22" rx="2.2" />
            <rect x="44.5" y="19" width="4.5" height="22" rx="2.2" />
            <ellipse cx="32" cy="20" rx="16.5" ry="13.5" />
          </g>
        ) : look.style === "bun" ? (
          <g fill={look.hair}>
            <circle cx="32" cy="9" r="7" />
            <ellipse cx="32" cy="21" rx="15.5" ry="13" />
          </g>
        ) : null}

        {/* Head */}
        <ellipse cx="32" cy="27.5" rx="14" ry="15.5" fill={look.skin} />

        {/* Hair top styles */}
        {look.style === "fade" || look.style === "low" || look.style === "waves" ? (
          <path
            d="M18 24c0-9 6-14 14-14s14 5 14 14c-2-4-6-6.5-14-6.5S20 20 18 24Z"
            fill={look.hair}
          />
        ) : look.style === "wrap" ? (
          <path
            d="M16.5 23c1-9.5 7-14.5 15.5-14.5S46.5 13.5 47.5 23c-4-3.5-9.5-5-15.5-5s-11.5 1.5-15.5 5Z"
            fill={pairColor}
            stroke="#FFFFFF"
            strokeOpacity="0.4"
            strokeWidth="1.2"
          />
        ) : (
          <path
            d="M18.5 22c2-6 7.5-9.5 13.5-9.5S43.5 16 45.5 22c-3.5-2.8-8-4-13.5-4s-10 1.2-13.5 4Z"
            fill={look.hair}
          />
        )}

        {/* Eyebrows */}
        <path
          d="M22.5 23.2q3.5-1.6 6.5 0"
          fill="none"
          stroke={look.hair}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M35 23.2q3.5-1.6 6.5 0"
          fill="none"
          stroke={look.hair}
          strokeWidth="1.6"
          strokeLinecap="round"
        />

        {/* Eyes */}
        <g
          className={isBlink ? "jp-blink" : idleClass}
          style={idleClass ? { animationDelay: idleDelay } : undefined}
        >
          <circle cx="25.8" cy="27.2" r="2.1" fill="#171614" />
          <circle cx="26.4" cy="26.6" r="0.65" fill="#FFFFFF" />
        </g>
        <g
          className={isWink ? "jp-wink" : isBlink ? "jp-blink" : idleClass}
          style={idleClass ? { animationDelay: idleDelay } : undefined}
        >
          <circle cx="38.2" cy="27.2" r="2.1" fill="#171614" />
          <circle cx="38.8" cy="26.6" r="0.65" fill="#FFFFFF" />
        </g>

        {/* Wink sparkle cue */}
        {isWink ? (
          <path d="M44.5 22l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1z" fill="#E8B021" />
        ) : null}

        {/* Glasses (always on for glasses seats, or pops on during adjust_glasses tell) */}
        {showGlasses ? (
          <g className={isGlasses ? "jp-glasses" : ""}>
            <rect
              x="21.2"
              y="24.3"
              width="9"
              height="6"
              rx="2.2"
              fill="#FFFFFF"
              fillOpacity="0.22"
              stroke="#171614"
              strokeWidth="1.5"
            />
            <rect
              x="33.8"
              y="24.3"
              width="9"
              height="6"
              rx="2.2"
              fill="#FFFFFF"
              fillOpacity="0.22"
              stroke="#171614"
              strokeWidth="1.5"
            />
            <line x1="30.2" y1="27.2" x2="33.8" y2="27.2" stroke="#171614" strokeWidth="1.5" />
          </g>
        ) : null}

        {/* Nose & warm smile */}
        <path
          d="M31.5 29.8q0.5 2 1.2 2.2"
          fill="none"
          stroke={look.shade}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d={isCough ? "M28.5 35.5q3.5-1.2 7 0" : "M27.5 34.8q4.5 3.2 9 0"}
          fill="none"
          stroke="#4A2517"
          strokeWidth="1.7"
          strokeLinecap="round"
        />

        {/* Scratch ear hand overlay */}
        {isEar ? (
          <g className="jp-ear">
            <circle
              cx="49.5"
              cy="30.5"
              r="4.2"
              fill={look.skin}
              stroke={look.shade}
              strokeWidth="1.1"
            />
          </g>
        ) : null}

        {/* Clear throat / cough hand near mouth */}
        {isCough ? (
          <g>
            <ellipse
              cx="35"
              cy="39"
              rx="5.5"
              ry="4.2"
              fill={look.skin}
              stroke={look.shade}
              strokeWidth="1.1"
            />
            <path
              d="M43 34l3-1.5M43.5 37l3.2 0.2"
              stroke="#9E4B18"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </g>
        ) : null}

        {/* Sip drink cup rising */}
        {isSip ? (
          <g className="jp-sip">
            <rect
              x="27"
              y="36"
              width="12"
              height="14"
              rx="2.5"
              fill="#9E4B18"
              stroke="#FFFFFF"
              strokeWidth="1.2"
            />
            <path
              d="M39 39h2.5a2.2 2.2 0 0 1 0 4.5H39"
              fill="none"
              stroke="#9E4B18"
              strokeWidth="1.6"
            />
          </g>
        ) : null}
      </g>

      {/* Mini card fidget badge beside portrait */}
      {isFidget ? (
        <g className="jp-fan" transform="translate(46 42)">
          <rect
            x="0"
            y="2"
            width="10"
            height="14"
            rx="2"
            fill="#9E4B18"
            transform="rotate(-14 5 9)"
          />
          <rect
            x="4"
            y="0"
            width="10"
            height="14"
            rx="2"
            fill="#FFFFFF"
            stroke="#9E4B18"
            strokeWidth="1.2"
            transform="rotate(10 9 7)"
          />
        </g>
      ) : null}
    </svg>
  );
}
