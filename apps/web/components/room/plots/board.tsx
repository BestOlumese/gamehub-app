"use client";

import { CITY_NAME, GROUP_COLOUR, naira, SPACES, type Space } from "@gamehub/engine/plots";
import {
  Banknote,
  Briefcase,
  Bus,
  BusFront,
  Droplet,
  Landmark,
  MessageCircle,
  PartyPopper,
  Plane,
  Shield,
  Siren,
  TrainFront,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { cellOf, tileCenter, tokenSpot, TRACKS } from "./geometry";
import { Token, useSeatColour } from "./tokens";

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

/** Crisp short labels for phones (< 480 px board) so every plot and space stays readable on-board. */
const SHORT_NAME: Record<string, string> = {
  Ojo: "Ojo",
  Challenge: "Chal.",
  Ikorodu: "IKD",
  Kubwa: "Kubwa",
  Apata: "Apata",
  Yaba: "Yaba",
  Woji: "Woji",
  "Trans-Ekulu": "Ekulu",
  Surulere: "S/Lere",
  Gwarinpa: "Gwarpa",
  "Sabon Gari": "S.Gari",
  Gbagada: "Gbgda",
  Bodija: "Bodija",
  "New GRA": "N.GRA",
  "Magodo GRA": "Magodo",
  "Independence Layout": "Indep.",
  "Nassarawa GRA": "Nasra",
  "Lekki Phase 1": "Lekki",
  "Old GRA": "O.GRA",
  "Wuse II": "Wuse2",
  Maitama: "Maitma",
  "Banana Island": "Banana",
  "Danfo Park": "Danfo",
  "BRT Terminal": "BRT",
  "Rail Station": "Rail",
  Airport: "Airpt",
  "Power Supply": "Power",
  "Water Board": "Water",
  "Area Levy": "Levy",
  "Diesel Money": "Diesel",
  Gist: "Gist",
  Hustle: "Hustle",
};

/** Outer corner rounding applied directly to corner tiles so the board never uses overflow-hidden. */
const CORNER_STYLE: Record<number, { radius: string; bg: string; badge: string }> = {
  0: { radius: "rounded-br-[19px]", bg: "#EDF6F0", badge: "bg-brand-soft text-brand-strong" },
  10: { radius: "rounded-bl-[19px]", bg: "#EFF3F5", badge: "bg-surface text-ink" },
  20: { radius: "rounded-tl-[19px]", bg: "#FCF6E6", badge: "bg-accent-soft text-ink" },
  30: { radius: "rounded-tr-[19px]", bg: "#FCF0EE", badge: "bg-danger-soft text-danger-strong" },
};

export type TileInfo = {
  owner: number | null;
  houses: number;
  mortgaged: boolean;
};

export type BoardPopup = {
  id: number;
  space: number;
  text: string;
  tone: "gain" | "loss" | "gold" | "siren" | "info";
};

export type BoardTransfer = {
  id: number;
  fromSpace: number;
  toSpace: number;
  tone: "gold" | "gain";
};

export type BoardRipple = {
  id: number;
  space: number;
  colour: string;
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

/** 2.5D architectural miniature bungalow with pitched roof, bright walls, and shadow. */
function HouseSvg() {
  return (
    <svg
      viewBox="0 0 22 22"
      className="h-[88%] w-auto drop-shadow-[0_1.5px_1.5px_rgb(16_24_20/0.38)]"
      aria-hidden="true"
    >
      <polygon points="3,10.5 11,4.5 19,10.5 11,14.2" fill="#2cc372" />
      <polygon points="3,10.5 11,4.5 11,14.2" fill="#46d889" />
      <polygon points="4.5,11 11,14.2 11,19.5 4.5,16.2" fill="#f5faf7" />
      <polygon points="11,14.2 17.5,11 17.5,16.2 11,19.5" fill="#cfe0d6" />
      <rect x="6.5" y="14.2" width="2.2" height="3.2" rx="0.4" fill="#185c37" />
      <polyline
        points="3,10.5 11,4.5 19,10.5"
        fill="none"
        stroke="#fff"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** 2.5D architectural hotel tower with stepped crown and glowing amber windows. */
function HotelSvg() {
  return (
    <svg
      viewBox="0 0 30 24"
      className="h-[92%] w-auto drop-shadow-[0_2px_2px_rgb(16_24_20/0.44)]"
      aria-hidden="true"
    >
      <polygon points="4,7.5 15,2 26,7.5 15,12" fill="#f06556" />
      <polygon points="4,7.5 15,2 15,12" fill="#f58376" />
      <polygon points="4.5,7.8 15,12 15,21.5 4.5,17" fill="#d03d2e" />
      <polygon points="15,12 25.5,7.8 25.5,17 15,21.5" fill="#9a261b" />
      <rect x="7" y="11" width="2.2" height="2.2" rx="0.4" fill="#fef08a" />
      <rect x="10.8" y="12.8" width="2.2" height="2.2" rx="0.4" fill="#fef08a" />
      <rect x="7" y="14.5" width="2.2" height="2.2" rx="0.4" fill="#fde047" />
      <rect x="17.2" y="12.6" width="2.2" height="2.2" rx="0.4" fill="#f59e0b" />
      <rect x="21" y="10.8" width="2.2" height="2.2" rx="0.4" fill="#f59e0b" />
      <rect x="17.2" y="16" width="2.2" height="2.2" rx="0.4" fill="#d97706" />
      <polyline
        points="4,7.5 15,2 26,7.5"
        fill="none"
        stroke="#fff"
        strokeWidth="1.15"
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
  const corner = CORNER_STYLE[space];
  const short = SHORT_NAME[sp.name] ?? sp.name;
  const label = `${describeSpace(sp)}${owned ? `, owned` : ""}${info.houses === 5 ? ", hotel" : info.houses ? `, ${info.houses} houses` : ""}${info.mortgaged ? ", mortgaged" : ""}`;

  return (
    <button
      type="button"
      onClick={() => onTap(space)}
      aria-label={label}
      style={{
        gridRow: row + 1,
        gridColumn: col + 1,
        background: corner ? corner.bg : "#FFFFFF",
        ...(info.mortgaged
          ? {
              backgroundImage:
                "linear-gradient(to top right, transparent calc(50% - 0.6px), rgba(22,33,28,.32) 50%, transparent calc(50% + 0.6px))",
            }
          : {}),
      }}
      className={`plots-tile relative flex min-h-0 min-w-0 border-[0.5px] border-[#d4dfd7] text-ink ${corner ? `${corner.radius} flex-col items-center justify-center shadow-[inset_0_1px_0_rgb(255_255_255/0.9)]` : INNER[side]} ${highlight ? "plots-active-tile" : ""} ${claimed ? "plots-claim-flash z-10" : ""} ${info.mortgaged ? "opacity-60" : ""}`}
    >
      {sp.kind === "plot" ? (
        <>
          {/* Inlaid enamel group colour band with subtle sheen and 2.5D miniature buildings */}
          <span
            className={`relative shrink-0 ${vertical ? "h-full w-[24%] @min-[480px]:w-[27%]" : "h-[24%] w-full @min-[480px]:h-[27%]"}`}
            style={{
              background: GROUP_COLOUR[sp.group],
              boxShadow:
                "inset 0 1px 0 rgb(255 255 255 / 0.28), inset 0 -1px 0 rgb(16 24 20 / 0.16)",
            }}
          >
            <Houses n={info.houses} vertical={vertical} pop={justBuilt} />
          </span>
          {owned ? (
            <span
              className={`shrink-0 ${vertical ? "h-full w-[6%]" : "h-[6%] w-full"}`}
              style={{ background: seatColour(info.owner as number) }}
              aria-hidden="true"
            />
          ) : null}
          <span className="flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center gap-[1px] px-[1px] leading-none @min-[480px]:gap-[0.9cqw]">
            <span className="max-w-full truncate text-[clamp(6px,1.72cqw,7.6px)] font-extrabold tracking-[-0.03em] text-ink @min-[480px]:hidden">
              {short}
            </span>
            <span className="hidden max-w-full truncate text-[1.32cqw] font-bold tracking-[-0.02em] text-ink @min-[480px]:block">
              {sp.name}
            </span>
            <span className="rounded-[2px] bg-[#16211c]/88 px-[2px] py-[0.5px] text-[clamp(5px,1.2cqw,6.4px)] font-bold tracking-[0.04em] text-white @min-[480px]:rounded-[3px] @min-[480px]:px-[0.55cqw] @min-[480px]:py-[0.18cqw] @min-[480px]:text-[1.4cqw] @min-[480px]:tracking-[0.06em]">
              {sp.city}
            </span>
            <span className="text-[clamp(5.6px,1.45cqw,7px)] font-semibold text-ink-2 tabular-nums @min-[480px]:text-[1.42cqw]">
              {naira(sp.price).replace("₦", "")}
            </span>
          </span>
        </>
      ) : space === 10 ? (
        /* Signature Police Post corner: inner barred cell box (top-right) + visiting lane (left) + bottom label */
        <span className="relative flex size-full items-end justify-center pb-[0.55cqw]">
          <span
            aria-hidden="true"
            className="absolute top-[8%] right-[8%] flex h-[56%] w-[56%] flex-col items-center justify-center rounded-[4px] border border-[#96a6b0] bg-[#e3eaee]/90 shadow-[inset_0_1px_2px_rgb(16_24_20/0.12)]"
            style={{
              backgroundImage:
                "repeating-linear-gradient(90deg, transparent, transparent 22%, rgb(58 72 82 / 0.22) 22%, rgb(58 72 82 / 0.22) 28%)",
            }}
          >
            <Shield className="size-[2.5cqw] text-[#3a4a55]" />
          </span>
          <span className="max-w-full truncate text-[max(6.5px,1.35cqw)] font-bold text-ink">
            Police
          </span>
        </span>
      ) : (
        <span className="flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center gap-[1px] px-[1px] leading-none @min-[480px]:gap-[0.55cqw]">
          {Icon ? (
            <span
              className={`flex items-center justify-center ${corner ? `rounded-full p-[0.7cqw] shadow-sm ${corner.badge}` : ""}`}
            >
              <Icon
                aria-hidden="true"
                className={
                  side === "corner" ? "size-[3.4cqw]" : "size-[2.25cqw] @min-[480px]:size-[2.7cqw]"
                }
                style={{ color: owned ? seatColour(info.owner as number) : undefined }}
              />
            </span>
          ) : sp.kind === "tax" ? (
            <Landmark
              aria-hidden="true"
              className="size-[2.25cqw] text-ink-2 @min-[480px]:size-[2.7cqw]"
            />
          ) : null}
          {side === "corner" ? (
            <span className="max-w-full truncate text-[max(7px,1.5cqw)] font-bold text-ink">
              {sp.name}
            </span>
          ) : (
            <>
              <span className="max-w-full truncate text-[clamp(5.8px,1.65cqw,7.5px)] font-bold tracking-[-0.03em] text-ink @min-[480px]:hidden">
                {short}
              </span>
              <span className="hidden max-w-full truncate text-[1.35cqw] font-semibold text-ink @min-[480px]:block">
                {sp.name}
              </span>
            </>
          )}
          {sp.kind === "tax" ? (
            <span className="text-[clamp(5.4px,1.4cqw,6.8px)] font-semibold text-ink-2 tabular-nums @min-[480px]:text-[1.42cqw]">
              {naira(sp.amount).replace("₦", "")}
            </span>
          ) : sp.kind === "transport" || sp.kind === "utility" ? (
            <span className="text-[clamp(5.2px,1.35cqw,6.6px)] font-semibold text-ink-2 tabular-nums @min-[480px]:text-[1.35cqw]">
              {naira(sp.price).replace("₦", "")}
            </span>
          ) : null}
        </span>
      )}
    </button>
  );
}

const POPUP_STYLE: Record<BoardPopup["tone"], string> = {
  gain: "bg-brand text-white border-brand-strong",
  loss: "bg-danger-strong text-white border-danger-strong",
  gold: "bg-accent text-ink border-[#c48d16]",
  siren: "bg-ink text-white border-danger",
  info: "bg-surface text-ink border-[#cdd8d0]",
};

function JailBarsSvg({ anim }: { anim: "drop" | "lift" }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden rounded-full ${anim === "drop" ? "plots-bars-drop" : "plots-bars-lift"}`}
    >
      <svg viewBox="0 0 24 24" className="block size-full">
        <circle cx="12" cy="12" r="11" fill="rgb(16 24 20 / 0.28)" />
        <path
          d="M7.2 3v18M12 2v20M16.8 3v18M4 8.5h16M4 15.5h16"
          stroke="#101814"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path
          d="M7.8 3.5v17M12.6 2.5v19M17.4 3.5v17"
          stroke="rgb(255 255 255 / 0.35)"
          strokeWidth="0.6"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

type Props = {
  tiles: TileInfo[];
  /** Token square per seat (bankrupt players left out). */
  pos: Array<number | null>;
  /** Per seat: detained attempts (non-null = behind bars inside Police Post cell). */
  detained?: Array<number | null>;
  /** Seat just released from Police Post (plays sliding-up bars animation). */
  releasedSeat?: number | null;
  /** The tile to highlight with a breathing spotlight (active player's tile). */
  highlight: number | null;
  /** The seat whose token is moving now. */
  mover: number | null;
  /** Increments per hop so the moving token plays a squash-and-stretch arc each square. */
  hopKey?: number;
  /** Seat currently sweeping across the board (Express flight or Police Post arrest). */
  flying?: { seat: number; kind: "express" | "police" } | null;
  /** Space just bought/won (plays claim flash). */
  claimedSpace?: number | null;
  /** Space just built on (plays 2.5D house/hotel drop-in pop). */
  builtSpace?: number | null;
  /** Flashes red/blue siren ring around board during Police Post arrest. */
  sirenKey?: number;
  /** Triggers subtle board thump on heavy rent or bankruptcy. */
  bumpKey?: number;
  /** Expanding ripple rings on recently stepped tiles. */
  ripples?: BoardRipple[];
  /** Animated coin trails arcing between tiles on rent, Payday, Owambe, and Ajo payouts. */
  transfers?: BoardTransfer[];
  /** Floating money/event pills anchored to tile centres. */
  popups?: BoardPopup[];
  /** Tilt mode: "auto" (desktop 2.5D, phone flat), "2.5d" (tilted everywhere), "flat" (flat everywhere). */
  tiltMode?: "auto" | "2.5d" | "flat";
  onTile: (space: number) => void;
  /** The centre panel. */
  children: ReactNode;
};

/** The whole Naija Plots board: studio white/sage 2.5D tabletop with thick slab edge and upright pieces. */
export function PlotsBoard({
  tiles,
  pos,
  detained,
  releasedSeat = null,
  highlight,
  mover,
  hopKey = 0,
  flying = null,
  claimedSpace = null,
  builtSpace = null,
  sirenKey = 0,
  bumpKey = 0,
  ripples = [],
  transfers = [],
  popups = [],
  tiltMode = "auto",
  onTile,
  children,
}: Props) {
  // Group tokens by (square, inCell) so detained players fan inside the Police Post cell and visitors outside.
  const bySlot = new Map<string, { sq: number; inCell: boolean; seats: number[] }>();
  pos.forEach((sq, seat) => {
    if (sq === null) return;
    const inCell = sq === 10 && detained?.[seat] !== null && detained?.[seat] !== undefined;
    const key = `${sq}-${inCell ? "c" : "v"}`;
    const slot = bySlot.get(key) ?? { sq, inCell, seats: [] };
    slot.seats.push(seat);
    bySlot.set(key, slot);
  });

  const stageTiltClass =
    tiltMode === "2.5d" ? "plots-tilt-on" : tiltMode === "auto" ? "plots-tilt-auto" : "";
  const thumpClass = bumpKey > 0 ? (bumpKey % 2 === 1 ? "plots-thump-a" : "plots-thump-b") : "";

  return (
    <div
      className={`plots-stage @container relative aspect-square w-full select-none ${stageTiltClass} ${thumpClass}`}
    >
      <div className="plots-board pointer-events-none relative size-full rounded-[20px]">
        {/* Grounded ambient shadow beneath the 2.5D tabletop slab */}
        <span aria-hidden="true" className="plots-board-shadow" />
        {/* Physical 3D bottom slab edge visible in 2.5D tilt */}
        <span aria-hidden="true" className="plots-board-slab" />

        {/* Main 11×11 board grid — deliberately NO overflow-hidden so 3D dice, standees & cards never clip */}
        <div
          className="plots-preserve pointer-events-none grid size-full rounded-[20px] border border-[#c3d1c8] bg-[#e5ede7] shadow-[inset_0_1px_0_rgb(255_255_255/0.85)]"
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
          {/* Refined sage-Ankara framed studio centre matte (preserve-3d, no overflow-hidden) */}
          <div
            className="plots-preserve pointer-events-none relative p-[2.1cqw]"
            style={{ gridRow: "2 / 11", gridColumn: "2 / 11" }}
          >
            <div
              aria-hidden="true"
              className="bg-ankara pointer-events-none absolute inset-0 rounded-[1.2cqw] bg-[#dfe9e2] opacity-55"
              style={{ backgroundSize: "3.6cqw 3.6cqw" }}
            />
            <div className="plots-preserve pointer-events-none relative flex size-full min-h-0 flex-col items-center justify-center gap-[1.35cqw] rounded-[1.6cqw] border border-[#d0dcd4] bg-[#F7FAF8] p-[2.2cqw] text-center shadow-[inset_0_2px_8px_rgb(16_24_20/0.06)]">
              {children}
            </div>
          </div>
        </div>

        {/* Police Post siren overlay pulse */}
        {sirenKey ? (
          <span
            key={`siren-${sirenKey}`}
            aria-hidden="true"
            className="plots-siren pointer-events-none absolute inset-0 z-30 rounded-[20px]"
            style={{ transform: "translateZ(8px)" }}
          />
        ) : null}

        {/* Landing ripple rings flat on the board plane */}
        {ripples.map((r) => {
          const at = tileCenter(r.space);
          return (
            <span
              key={r.id}
              aria-hidden="true"
              className="plots-ripple pointer-events-none absolute z-15 rounded-full border-2"
              style={{
                left: `${at.x}%`,
                top: `${at.y}%`,
                width: "max(18px, 4.4cqw)",
                height: "max(18px, 4.4cqw)",
                borderColor: r.colour,
              }}
            />
          );
        })}

        {/* Upright 3D pawn standees: flat ground shadow + counter-tilted piece with pedestal rim */}
        {[...bySlot.values()].flatMap(({ sq, inCell, seats }) =>
          seats.map((seat, k) => {
            const at = tokenSpot(sq, k, seats.length, inCell);
            const isFly = flying?.seat === seat;
            const isHop = !isFly && mover === seat && hopKey > 0;
            const showLiftBars = !inCell && releasedSeat === seat && sq === 10;
            return (
              <span
                key={seat}
                className={`plots-preserve pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 transition-[left,top] ease-out motion-reduce:transition-none ${isFly ? "duration-[440ms]" : "duration-[85ms]"}`}
                style={{
                  left: `${at.x}%`,
                  top: `${at.y}%`,
                  width: "max(15px, 3.8cqw)",
                  height: "max(15px, 3.8cqw)",
                }}
              >
                {/* Ground shadow on the board plane */}
                <span
                  key={isHop ? `sh-${hopKey}` : "sh"}
                  aria-hidden="true"
                  className={`absolute inset-x-[10%] -bottom-[10%] h-[30%] rounded-full bg-[#101814]/32 blur-[1.2px] ${isHop ? "plots-hop-shadow" : isFly ? "scale-50 opacity-15" : ""}`}
                  style={{ transform: "translateZ(1px)" }}
                />
                {/* Upright counter-tilted standee wrapper */}
                <span className="plots-standee relative block size-full">
                  <span
                    key={isFly ? `fly-${flying.kind}-${sq}` : isHop ? `hop-${hopKey}` : "idle"}
                    className={`relative block size-full rounded-full ${isFly ? "plots-fly" : isHop ? "plots-hop" : ""}`}
                    style={{
                      boxShadow: "0 2.5px 0 rgb(16 24 20 / 0.34)",
                      filter: isFly
                        ? flying.kind === "police"
                          ? "drop-shadow(0 6px 6px rgb(220 76 62 / 0.55))"
                          : "drop-shadow(0 6px 6px rgb(10 123 76 / 0.48))"
                        : mover === seat
                          ? "drop-shadow(0 3px 3px rgb(16 24 20 / 0.36))"
                          : "drop-shadow(0 1.5px 2px rgb(16 24 20 / 0.24))",
                    }}
                  >
                    <Token seat={seat} />
                    {inCell ? <JailBarsSvg anim="drop" /> : null}
                    {showLiftBars ? <JailBarsSvg anim="lift" /> : null}
                  </span>
                </span>
              </span>
            );
          }),
        )}

        {/* Animated naira coin trails arcing between payer and receiver */}
        {transfers.flatMap((t) => {
          const from = tileCenter(t.fromSpace);
          const to = tileCenter(t.toSpace);
          return [0, 1, 2, 3].map((i) => (
            <span
              key={`${t.id}-${i}`}
              aria-hidden="true"
              className={`plots-coin pointer-events-none absolute z-30 flex items-center justify-center rounded-full border text-[8px] font-black shadow-sm ${t.tone === "gold" ? "border-[#c48d16] bg-accent text-ink" : "border-brand-strong bg-brand text-white"}`}
              style={
                {
                  width: "max(13px, 2.6cqw)",
                  height: "max(13px, 2.6cqw)",
                  "--fx": `${from.x}%`,
                  "--fy": `${from.y}%`,
                  "--tx": `${to.x}%`,
                  "--ty": `${to.y}%`,
                  animationDelay: `${i * 65}ms`,
                } as CSSProperties
              }
            >
              ₦
            </span>
          ));
        })}

        {/* Floating money & event pills anchored to exact tile coordinates */}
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
