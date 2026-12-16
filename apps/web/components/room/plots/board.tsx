"use client";

import { CITY_NAME, GROUP_COLOUR, naira, SPACES, type Space } from "@gamehub/engine/plots";
import {
  Banknote,
  Briefcase,
  BusFront,
  Bus,
  Droplet,
  MessageCircle,
  PartyPopper,
  Plane,
  Landmark,
  Shield,
  Siren,
  TrainFront,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { cellOf, tileCenter, tokenSpot, TRACKS } from "./geometry";
import { Token, useSeatColour } from "./tokens";

// Cream board, ink lines (decided with Best, Oct 2026; docs/11-design-system.md).
const TILE = "#FFFDF7";
const CORNER = "#F2E6CC";

const ICON: Record<string, LucideIcon> = {
  "Danfo Park": Bus,
  "BRT Terminal": BusFront,
  "Rail Station": TrainFront,
  Airport: Plane,
  "Power Supply": Zap,
  "Water Board": Droplet,
  Gist: MessageCircle,
  Hustle: Briefcase,
  Payday: Banknote,
  "Police Post": Shield,
  Owambe: PartyPopper,
  Checkpoint: Siren,
};

export type TileInfo = {
  owner: number | null;
  houses: number;
  mortgaged: boolean;
};

/** Words for a tile, for screen readers and the plot card. */
export function describeSpace(sp: Space): string {
  if (sp.kind === "plot") return `${sp.name}, ${CITY_NAME[sp.city]}, ${naira(sp.price)}`;
  if (sp.kind === "transport" || sp.kind === "utility") return `${sp.name}, ${naira(sp.price)}`;
  if (sp.kind === "tax") return `${sp.name}: pay ${naira(sp.amount)}`;
  return sp.name;
}

/** Band and owner strip sit on the tile's inner edge (towards the centre). */
const INNER: Record<string, string> = {
  bottom: "flex-col",
  top: "flex-col-reverse",
  left: "flex-row-reverse",
  right: "flex-row",
};

function HouseSvg() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="h-[82%] w-auto drop-shadow-[0_1px_1px_rgb(0_0_0/0.35)]"
      aria-hidden="true"
    >
      {/* Isometric 2.5D pitched-roof house */}
      <polygon points="3,10 10,5 17,10 10,14" fill="#36c275" />
      <polygon points="3,10 10,14 10,18.5 3,15" fill="#1d8a4e" />
      <polygon points="10,14 17,10 17,15 10,18.5" fill="#125e34" />
      <polyline
        points="3,10 10,5 17,10"
        fill="none"
        stroke="#fff"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function HotelSvg() {
  return (
    <svg
      viewBox="0 0 28 22"
      className="h-[88%] w-auto drop-shadow-[0_1.5px_1.5px_rgb(0_0_0/0.4)]"
      aria-hidden="true"
    >
      {/* Isometric 2.5D hotel tower with subtle gold windows */}
      <polygon points="4,7 14,2 24,7 14,11.5" fill="#ec5b4b" />
      <polygon points="4,7 14,11.5 14,20 4,15.5" fill="#c0392b" />
      <polygon points="14,11.5 24,7 24,15.5 14,20" fill="#892218" />
      <rect x="6.5" y="10.5" width="2" height="2" rx="0.4" fill="#fde68a" />
      <rect x="10" y="12.2" width="2" height="2" rx="0.4" fill="#fde68a" />
      <rect x="16.5" y="12" width="2" height="2" rx="0.4" fill="#f59e0b" />
      <rect x="20" y="10.2" width="2" height="2" rx="0.4" fill="#f59e0b" />
      <polyline
        points="4,7 14,2 24,7"
        fill="none"
        stroke="#fff"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Houses({ n, vertical, pop }: { n: number; vertical: boolean; pop: boolean }) {
  if (!n) return null;
  return (
    <span
      className={`absolute inset-0 flex items-center justify-center gap-[2%] ${vertical ? "flex-col" : ""}`}
      aria-hidden="true"
    >
      {n === 5 ? (
        <span
          key="hotel"
          className={`flex h-full items-center justify-center ${pop ? "plots-build-pop" : ""}`}
        >
          <HotelSvg />
        </span>
      ) : (
        Array.from({ length: n }, (_, k) => (
          <span
            key={k}
            className={`flex items-center justify-center ${vertical ? "h-[24%] w-full" : "h-full w-[24%]"} ${pop && k === n - 1 ? "plots-build-pop" : ""}`}
          >
            <HouseSvg />
          </span>
        ))
      )}
    </span>
  );
}

function Tile({
  space,
  info,
  highlight,
  claimed,
  justBuilt,
  onTap,
}: {
  space: number;
  info: TileInfo;
  highlight: boolean;
  claimed: boolean;
  justBuilt: boolean;
  onTap: (space: number) => void;
}) {
  const seatColour = useSeatColour();
  const sp = SPACES[space] as Space;
  const { row, col, side } = cellOf(space);
  const Icon = ICON[sp.name];
  const vertical = side === "left" || side === "right";
  const owned = info.owner !== null;
  const label = `${describeSpace(sp)}${owned ? `, owned` : ""}${info.houses === 5 ? ", hotel" : info.houses ? `, ${info.houses} houses` : ""}${info.mortgaged ? ", mortgaged" : ""}`;

  return (
    <button
      type="button"
      onClick={() => onTap(space)}
      aria-label={label}
      style={{
        gridRow: row + 1,
        gridColumn: col + 1,
        background: side === "corner" ? CORNER : TILE,
        ...(info.mortgaged
          ? {
              backgroundImage:
                "linear-gradient(to top right, transparent calc(50% - 0.6px), rgba(26,28,32,.35) 50%, transparent calc(50% + 0.6px))",
            }
          : {}),
      }}
      className={`relative flex min-h-0 min-w-0 overflow-hidden border-[0.5px] border-ink/15 text-ink transition-shadow hover:z-10 hover:shadow-[inset_0_0_0_1.5px_rgb(16_20_24/0.22)] ${side === "corner" ? "flex-col items-center justify-center shadow-[inset_0_1px_0_rgb(255_255_255/0.7)]" : INNER[side]} ${highlight ? "z-10 outline-2 -outline-offset-2 outline-accent" : ""} ${claimed ? "plots-claim-flash z-10" : ""} ${info.mortgaged ? "opacity-60" : ""}`}
    >
      {sp.kind === "plot" ? (
        <>
          {/* Group colour band, with 2.5D isometric houses on it; the owner's colour just inside. */}
          <span
            className={`relative shrink-0 shadow-[inset_0_-1px_0_rgb(0_0_0/0.15)] ${vertical ? "h-full w-[27%]" : "h-[27%] w-full"}`}
            style={{ background: GROUP_COLOUR[sp.group] }}
          >
            <Houses n={info.houses} vertical={vertical} pop={justBuilt} />
          </span>
          {owned ? (
            <span
              className={`shrink-0 ${vertical ? "h-full w-[7%]" : "h-[7%] w-full"}`}
              style={{ background: seatColour(info.owner as number) }}
              aria-hidden="true"
            />
          ) : null}
          <span className="flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center gap-[1cqw] px-px leading-none">
            <span className="hidden max-w-full truncate text-[1.45cqw] font-semibold @min-[480px]:block">
              {sp.name}
            </span>
            <span className="rounded-[2px] bg-ink/85 px-[max(3px,0.6cqw)] py-[0.15cqw] text-[max(6.5px,1.5cqw)] font-bold tracking-[0.06em] text-white">
              {sp.city}
            </span>
            <span className="text-[max(6.5px,1.45cqw)] font-semibold text-ink-2 tabular-nums">
              {naira(sp.price).replace("₦", "")}
            </span>
          </span>
        </>
      ) : (
        <span className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[0.6cqw] px-px leading-none">
          {Icon ? (
            <Icon
              aria-hidden="true"
              className={side === "corner" ? "size-[4.2cqw]" : "size-[2.8cqw]"}
              style={{ color: owned ? seatColour(info.owner as number) : undefined }}
            />
          ) : sp.kind === "tax" ? (
            <Landmark aria-hidden="true" className="size-[2.8cqw]" />
          ) : null}
          <span
            className={`max-w-full truncate font-semibold ${side === "corner" ? "text-[max(7px,1.6cqw)]" : "hidden text-[1.35cqw] @min-[480px]:block"}`}
          >
            {sp.name}
          </span>
          {sp.kind === "tax" ? (
            <span className="text-[max(6.5px,1.45cqw)] font-semibold text-ink-2">
              {naira(sp.amount).replace("₦", "")}
            </span>
          ) : null}
        </span>
      )}
    </button>
  );
}

export type BoardPopup = {
  id: number;
  space: number;
  text: string;
  tone: "gain" | "loss" | "gold" | "siren" | "info";
};

const POPUP_STYLE: Record<BoardPopup["tone"], string> = {
  gain: "bg-brand text-white border-brand-strong",
  loss: "bg-danger-strong text-white border-danger-strong",
  gold: "bg-accent text-ink border-[#b98015]",
  siren: "bg-ink text-white border-danger",
  info: "bg-surface text-ink border-line",
};

type Props = {
  tiles: TileInfo[];
  /** Token square per seat (bankrupt players left out). */
  pos: Array<number | null>;
  /** Per seat: detained attempts (non-null = behind bars at Police Post). */
  detained?: Array<number | null>;
  /** The tile to ring (where the player on turn stands). */
  highlight: number | null;
  /** The seat whose token is lifted (moving now). */
  mover: number | null;
  /** Increments per hop so the moving token plays a crisp bounce arc each square. */
  hopKey?: number;
  /** Seat currently sweeping across the board (Express flight or Police Post arrest). */
  flying?: { seat: number; kind: "express" | "police" } | null;
  /** Space just bought/won (plays claim flash). */
  claimedSpace?: number | null;
  /** Space just built on (plays 2.5D house/hotel drop-in pop). */
  builtSpace?: number | null;
  /** Flashes red/blue siren ring around board during Police Post arrest. */
  sirenKey?: number;
  /** Triggers subtle board thump on huge rent hit. */
  bumpKey?: number;
  /** Floating money/event pills positioned over specific tiles. */
  popups?: BoardPopup[];
  /** Desktop-only subtle 2.5D tabletop tilt. */
  tilted?: boolean;
  onTile: (space: number) => void;
  /** The centre panel. */
  children: ReactNode;
};

/** The whole board, always on screen: 40 tiles round a centre panel framed in Ankara. */
export function PlotsBoard({
  tiles,
  pos,
  detained,
  highlight,
  mover,
  hopKey = 0,
  flying = null,
  claimedSpace = null,
  builtSpace = null,
  sirenKey = 0,
  bumpKey = 0,
  popups = [],
  tilted = false,
  onTile,
  children,
}: Props) {
  // Group tokens by square so several fan out.
  const bySquare = new Map<number, number[]>();
  pos.forEach((sq, seat) => {
    if (sq === null) return;
    bySquare.set(sq, [...(bySquare.get(sq) ?? []), seat]);
  });
  const thumpClass = bumpKey > 0 ? (bumpKey % 2 === 1 ? "plots-thump-a" : "plots-thump-b") : "";
  return (
    <div
      className={`@container relative aspect-square w-full select-none ${tilted ? "plots-stage-tilt" : ""} ${thumpClass}`}
    >
      <div
        className={`plots-board-frame relative size-full rounded-card transition-[transform,box-shadow] duration-300 ease-standard ${tilted ? "plots-board-tilted" : ""}`}
      >
        <div
          className="grid size-full overflow-hidden rounded-card border border-ink/25 bg-[#e6dac0]"
          style={{ gridTemplateColumns: TRACKS, gridTemplateRows: TRACKS }}
        >
          {SPACES.map((_, i) => (
            <Tile
              key={i}
              space={i}
              info={tiles[i] ?? { owner: null, houses: 0, mortgaged: false }}
              highlight={highlight === i}
              claimed={claimedSpace === i}
              justBuilt={builtSpace === i}
              onTap={onTile}
            />
          ))}
          <div
            className="bg-ankara p-[2.6cqw]"
            style={{ gridRow: "2 / 11", gridColumn: "2 / 11", backgroundSize: "4cqw 4cqw" }}
          >
            <div className="flex size-full min-h-0 flex-col items-center justify-center gap-[1.4cqw] overflow-hidden rounded-[1.4cqw] bg-[#F7F1E3] p-[2.2cqw] text-center shadow-[inset_0_2px_6px_rgb(16_20_24/0.08)]">
              {children}
            </div>
          </div>
        </div>

        {/* Police Post siren overlay pulse */}
        {sirenKey ? (
          <span
            key={`siren-${sirenKey}`}
            aria-hidden="true"
            className="plots-siren pointer-events-none absolute inset-0 z-30 rounded-card"
          />
        ) : null}

        {/* Tokens: 2.5D piece with soft ground shadow, arc bounce on hops, flight arc on Express/Police, and bars when detained. */}
        {[...bySquare.entries()].flatMap(([sq, seats]) =>
          seats.map((seat, k) => {
            const at = tokenSpot(sq, k, seats.length);
            const isFly = flying?.seat === seat;
            const isHop = !isFly && mover === seat && hopKey > 0;
            const inBars = sq === 10 && detained?.[seat] !== null && detained?.[seat] !== undefined;
            return (
              <span
                key={seat}
                className={`pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 transition-[left,top] ease-out motion-reduce:transition-none ${isFly ? "duration-[440ms]" : "duration-[85ms]"}`}
                style={{
                  left: `${at.x}%`,
                  top: `${at.y}%`,
                  width: "max(14px, 3.6cqw)",
                  height: "max(14px, 3.6cqw)",
                }}
              >
                {/* Ground shadow */}
                <span
                  key={isHop ? `sh-${hopKey}` : "sh"}
                  aria-hidden="true"
                  className={`absolute inset-x-[12%] -bottom-[14%] h-[28%] rounded-full bg-ink/30 blur-[1px] ${isHop ? "plots-hop-shadow" : isFly ? "scale-50 opacity-15" : ""}`}
                />
                {/* Token disc */}
                <span
                  key={isFly ? `fly-${flying.kind}-${sq}` : isHop ? `hop-${hopKey}` : "idle"}
                  className={`relative block size-full ${isFly ? "plots-fly" : isHop ? "plots-hop" : ""}`}
                  style={{
                    filter: isFly
                      ? flying.kind === "police"
                        ? "drop-shadow(0 5px 5px rgb(220 76 62 / 0.55))"
                        : "drop-shadow(0 5px 5px rgb(10 123 76 / 0.45))"
                      : mover === seat
                        ? "drop-shadow(0 3px 3px rgb(16 20 24 / 0.35))"
                        : "drop-shadow(0 1.5px 1.5px rgb(16 20 24 / 0.25))",
                  }}
                >
                  <Token seat={seat} />
                  {inBars ? (
                    <svg
                      viewBox="0 0 24 24"
                      className="pointer-events-none absolute inset-0 size-full"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="12" r="11" fill="rgb(16 20 24 / 0.28)" />
                      <path
                        d="M7.5 3.5v17M12 2.2v19.6M16.5 3.5v17"
                        stroke="#101418"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </svg>
                  ) : null}
                </span>
              </span>
            );
          }),
        )}

        {/* Floating money & event popups anchored to exact tile coordinates */}
        {popups.map((p) => {
          const at = tileCenter(p.space);
          return (
            <span
              key={p.id}
              aria-hidden="true"
              className={`plots-float-up pointer-events-none absolute z-30 rounded-full border px-2 py-0.5 font-display text-[max(10px,2cqw)] font-extrabold whitespace-nowrap shadow-md tabular-nums ${POPUP_STYLE[p.tone]}`}
              style={{ left: `${at.x}%`, top: `${at.y}%` }}
            >
              {p.text}
            </span>
          );
        })}
      </div>
    </div>
  );
}
