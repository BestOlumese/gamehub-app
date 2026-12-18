"use client";

import { MOLE_AVATARS } from "@gamehub/engine/mole";
import type { SeatPublic } from "@gamehub/protocol";

/** Pick each seat's character look index (0..7), respecting lobby picks and filling unclaimed seats. */
export function moleAvatarsFor(seats: readonly Pick<SeatPublic, "token">[]): number[] {
  const used = new Set<number>();
  const out = seats.map((s) => {
    if (
      typeof s.token === "number" &&
      s.token >= 0 &&
      s.token < MOLE_AVATARS.length &&
      !used.has(s.token)
    ) {
      used.add(s.token);
      return s.token;
    }
    return -1;
  });
  let next = 0;
  return out.map((t) => {
    if (t >= 0) return t;
    while (used.has(next) && next < MOLE_AVATARS.length) next++;
    const pick = next % MOLE_AVATARS.length;
    used.add(pick);
    next++;
    return pick;
  });
}

/**
 * Original expressive top-down / studio character portrait for The Mole.
 * Distinct silhouette, warm studio skin tone, coloured jacket, and unique signature accessory
 * (Cap, Glasses, Gele headwrap, Headphones, Bucket Hat, Crown, Scarf, Visor).
 */
export function MoleAvatarArt({
  avatarIndex,
  size = 36,
  ghost = false,
  className = "",
}: {
  avatarIndex: number;
  size?: number;
  ghost?: boolean;
  className?: string;
}) {
  const spec = MOLE_AVATARS[avatarIndex % MOLE_AVATARS.length] ?? MOLE_AVATARS[0];
  const color = spec?.color ?? "#A61E4D";
  const soft = spec?.soft ?? "#FCEBF1";
  const id = spec?.id ?? "cap";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      aria-hidden="true"
      className={`${ghost ? "opacity-55" : ""} ${className}`}
    >
      {/* Coloured studio medallion backdrop */}
      <circle cx="22" cy="22" r="20" fill={soft} stroke={color} strokeWidth="2.2" />
      {/* Shoulders / outfit */}
      <path d="M9.5 37.5C11.5 31.2 16 28.5 22 28.5C28 28.5 32.5 31.2 34.5 37.5" fill={color} />
      {/* Head */}
      <circle cx="22" cy="20.5" r="8.2" fill="#8C5332" stroke="#101418" strokeWidth="1.2" />
      {/* Expressive eyes */}
      {ghost ? (
        <g stroke="#101418" strokeWidth="1.5" strokeLinecap="round">
          <path d="M18 19.5l2 2M20 19.5l-2 2M24 19.5l2 2M26 19.5l-2 2" />
        </g>
      ) : (
        <g fill="#101418">
          <circle cx="19" cy="20.5" r="1.25" />
          <circle cx="25" cy="20.5" r="1.25" />
          <path
            d="M19.5 24.2c1.4 1.1 3.6 1.1 5 0"
            stroke="#101418"
            strokeWidth="1.2"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      )}

      {/* Signature accessory per character */}
      {id === "cap" ? (
        <g>
          <path
            d="M13.5 16.5C14.5 11.2 29.5 11.2 30.5 16.5Z"
            fill={color}
            stroke="#101418"
            strokeWidth="1.2"
          />
          <path d="M12 16.5h21" stroke="#101418" strokeWidth="2" strokeLinecap="round" />
        </g>
      ) : id === "glasses" ? (
        <g stroke="#101418" strokeWidth="1.5" fill="#FFFFFF" fillOpacity="0.45">
          <rect x="15.2" y="18.2" width="5.6" height="4.4" rx="1.6" />
          <rect x="23.2" y="18.2" width="5.6" height="4.4" rx="1.6" />
          <line x1="20.8" y1="20.2" x2="23.2" y2="20.2" />
        </g>
      ) : id === "gele" ? (
        <g>
          <path
            d="M12.5 17.5C11 11.5 17.5 8.5 22 9.5C26.5 8.5 33 11.5 31.5 17.5C27.5 15.2 16.5 15.2 12.5 17.5Z"
            fill={color}
            stroke="#101418"
            strokeWidth="1.2"
          />
          <path
            d="M15 14c4-1.8 10-1.8 14 0"
            stroke="#FEF5DC"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>
      ) : id === "headphones" ? (
        <g>
          <path
            d="M12.5 20.5C12.5 12.5 31.5 12.5 31.5 20.5"
            stroke="#101418"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
          />
          <rect
            x="10.2"
            y="18"
            width="3.8"
            height="6.5"
            rx="1.8"
            fill={color}
            stroke="#101418"
            strokeWidth="1.1"
          />
          <rect
            x="30"
            y="18"
            width="3.8"
            height="6.5"
            rx="1.8"
            fill={color}
            stroke="#101418"
            strokeWidth="1.1"
          />
        </g>
      ) : id === "bucket" ? (
        <g>
          <path d="M15 15.5l1.2-5h11.6l1.2 5Z" fill={color} stroke="#101418" strokeWidth="1.2" />
          <path
            d="M11.5 16.2c4.5-1.5 16.5-1.5 21 0"
            stroke={color}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M11.5 16.2c4.5-1.5 16.5-1.5 21 0"
            stroke="#101418"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </g>
      ) : id === "crown" ? (
        <path
          d="M14.5 15.2L15.8 9.8L19.5 12.8L22 8.5L24.5 12.8L28.2 9.8L29.5 15.2Z"
          fill="#E8B021"
          stroke="#101418"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      ) : id === "scarf" ? (
        <g>
          <rect
            x="14.5"
            y="27.2"
            width="15"
            height="4.2"
            rx="2"
            fill="#E8B021"
            stroke="#101418"
            strokeWidth="1.1"
          />
          <path
            d="M25.5 30.5l2 6.5h-3.6l-1.2-6.5Z"
            fill="#E8B021"
            stroke="#101418"
            strokeWidth="1.1"
          />
        </g>
      ) : (
        /* visor */
        <rect
          x="14.5"
          y="17.8"
          width="15"
          height="5"
          rx="2.5"
          fill={color}
          fillOpacity="0.88"
          stroke="#101418"
          strokeWidth="1.2"
        />
      )}
    </svg>
  );
}
