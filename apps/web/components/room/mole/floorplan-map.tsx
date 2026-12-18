"use client";

import {
  getMoleMap,
  isMoleTeam,
  MOLE_AVATARS,
  nextStepToward,
  ventTargetsFor,
  type MoleMapId,
  type MoleRoomDef,
  type MoleRoomProp,
  type MoleView,
} from "@gamehub/engine/mole";
import type { SeatPublic } from "@gamehub/protocol";
import { seatName } from "../rps/names";

type Props = {
  view: MoleView;
  seats: SeatPublic[];
  avatars: number[];
  you: number | "spectator";
  canMove: boolean;
  /** Optional objective room ID (nearest task or crisis room) highlighted with a directional beacon. */
  guideRoomId?: string | null;
  /** Optional target room currently being walked toward via auto-step. */
  destinationRoomId?: string | null;
  onMove: (roomId: string) => void;
  onVent: (roomId: string) => void;
  /** Tap a non-adjacent room to auto-step 1 room toward it (zero silent ignored taps!). */
  onTapDistantRoom?: (roomId: string, firstStepRoomId: string) => void;
  /** Tap the active task / crisis / report hotspot right inside your current room! */
  onTapCurrentAction?: () => void;
};

/** Rich sunlit per-map architectural theme tokens for the 2.5D board diorama. */
const MAP_PALETTE: Record<
  MoleMapId,
  { ground: string; groundGrid: string; floorPattern: string; trim: string; corridor: string }
> = {
  compound: {
    ground: "#E7EFE4",
    groundGrid: "#D3E0CE",
    floorPattern: "url(#mole-tile-warm)",
    trim: "#C5B49A",
    corridor: "#F7F1E4",
  },
  hostel: {
    ground: "#E6ECF4",
    groundGrid: "#CFD9E8",
    floorPattern: "url(#mole-tile-cool)",
    trim: "#AEBEDA",
    corridor: "#F1F5FA",
  },
  outpost: {
    ground: "#E4EFF0",
    groundGrid: "#C8DCE0",
    floorPattern: "url(#mole-tile-tech)",
    trim: "#9ABCC2",
    corridor: "#EFF7F8",
  },
  manor: {
    ground: "#EFE9E0",
    groundGrid: "#DFD5C5",
    floorPattern: "url(#mole-tile-wood)",
    trim: "#BFA98E",
    corridor: "#F8F3EB",
  },
};

/** Illustrated multi-layer 2.5D architectural room interiors & furniture props. */
function RoomPropArt({
  prop,
  cx,
  cy,
  accent,
}: {
  prop: MoleRoomProp;
  cx: number;
  cy: number;
  accent: string;
}) {
  const x = cx - 44;
  const y = cy - 26;
  switch (prop) {
    case "bell":
      return (
        <g transform={`translate(${x} ${y})`}>
          {/* Interlock courtyard plaza medallion + palm accents */}
          <ellipse
            cx="44"
            cy="30"
            rx="34"
            ry="20"
            fill="#F4EAD4"
            stroke="#D7C7A8"
            strokeWidth="1.2"
          />
          <ellipse
            cx="44"
            cy="30"
            rx="22"
            ry="13"
            fill="#FDF8EC"
            stroke="#E5D8BC"
            strokeWidth="1"
          />
          {/* Decorative potted palms in upper corners */}
          <g transform="translate(8 6)">
            <circle cx="5" cy="5" r="5.5" fill="#168A57" opacity="0.82" />
            <circle cx="8" cy="3" r="3.5" fill="#22A86B" opacity="0.9" />
            <circle cx="5" cy="5" r="2" fill="#7C5128" />
          </g>
          <g transform="translate(72 6)">
            <circle cx="5" cy="5" r="5.5" fill="#168A57" opacity="0.82" />
            <circle cx="2" cy="3" r="3.5" fill="#22A86B" opacity="0.9" />
            <circle cx="5" cy="5" r="2" fill="#7C5128" />
          </g>
          {/* Gleaming brass compound emergency bell on stand */}
          <ellipse cx="44" cy="34" rx="11" ry="5" fill="#101418" opacity="0.12" />
          <circle cx="44" cy="27" r="14" fill="#FEF5DC" stroke="#C4840F" strokeWidth="1.8" />
          <path
            d="M36.5 31h15l-2-8a5.5 5.5 0 0 0-11 0l-2 8Z"
            fill="#E8B021"
            stroke="#7C5128"
            strokeWidth="1.3"
          />
          <path
            d="M40 24c1.2-2.2 4-2.5 5.5-1"
            stroke="#FFFBEB"
            strokeWidth="1.3"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="44" cy="33" r="2.2" fill="#7C5128" />
        </g>
      );
    case "generator":
      return (
        <g transform={`translate(${x} ${y})`}>
          {/* Concrete slab */}
          <rect
            x="10"
            y="10"
            width="68"
            height="36"
            rx="5"
            fill="#E3E6E0"
            stroke="#B7BDB4"
            strokeWidth="1.2"
          />
          {/* Mikano-style yellow compound generator housing */}
          <rect
            x="16"
            y="14"
            width="44"
            height="27"
            rx="4"
            fill="#F2BE32"
            stroke="#101418"
            strokeWidth="1.4"
          />
          <rect x="16" y="14" width="44" height="7" rx="3" fill="#27303F" />
          {/* Exhaust pipe & louvers */}
          <rect
            x="20"
            y="24"
            width="12"
            height="12"
            rx="1.5"
            fill="#D99B16"
            stroke="#101418"
            strokeWidth="1"
          />
          <line x1="22" y1="27" x2="30" y2="27" stroke="#101418" strokeWidth="1" />
          <line x1="22" y1="30" x2="30" y2="30" stroke="#101418" strokeWidth="1" />
          <line x1="22" y1="33" x2="30" y2="33" stroke="#101418" strokeWidth="1" />
          {/* Lightning badge */}
          <path d="M46 22l-5 8h4.5l-2 7.5 7-10.5H46l2-5Z" fill="#101418" />
          {/* Red diesel jerrycan beside generator */}
          <rect
            x="64"
            y="21"
            width="11"
            height="15"
            rx="2.5"
            fill="#D9473A"
            stroke="#101418"
            strokeWidth="1.2"
          />
          <rect x="67" y="18" width="5" height="3.5" rx="1" fill="#101418" />
        </g>
      );
    case "cctv":
      return (
        <g transform={`translate(${x} ${y})`}>
          {/* Security desk & floor mat */}
          <rect
            x="12"
            y="10"
            width="64"
            height="24"
            rx="4"
            fill="#3B424D"
            stroke="#101418"
            strokeWidth="1.4"
          />
          {/* 3 live surveillance monitors */}
          <rect
            x="17"
            y="14"
            width="16"
            height="13"
            rx="2"
            fill="#0F172A"
            stroke="#64748B"
            strokeWidth="1"
          />
          <rect x="19" y="16" width="12" height="9" rx="1" fill="#2563EB" opacity="0.85" />
          <rect
            x="36"
            y="14"
            width="16"
            height="13"
            rx="2"
            fill="#0F172A"
            stroke="#64748B"
            strokeWidth="1"
          />
          <rect x="38" y="16" width="12" height="9" rx="1" fill="#0A7B4C" opacity="0.88" />
          <rect
            x="55"
            y="14"
            width="16"
            height="13"
            rx="2"
            fill="#0F172A"
            stroke="#64748B"
            strokeWidth="1"
          />
          <rect x="57" y="16" width="12" height="9" rx="1" fill="#0EA5E9" opacity="0.82" />
          {/* Recording LEDs */}
          <circle cx="29" cy="18" r="1.5" fill="#EF4444" />
          <circle cx="48" cy="18" r="1.5" fill="#EF4444" />
          <circle cx="67" cy="18" r="1.5" fill="#EF4444" />
          {/* Swivel security chair */}
          <circle cx="44" cy="42" r="7.5" fill="#1E293B" stroke="#101418" strokeWidth="1.2" />
          <path
            d="M37 44c2 3.5 12 3.5 14 0"
            stroke="#64748B"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      );
    case "kitchen":
      return (
        <g transform={`translate(${x} ${y})`}>
          {/* Kitchen counter L-unit */}
          <rect
            x="10"
            y="9"
            width="52"
            height="17"
            rx="3"
            fill="#F1ECE1"
            stroke="#8C7E6B"
            strokeWidth="1.3"
          />
          {/* Gas cooker with glowing burner & red jollof pot! */}
          <rect x="14" y="11" width="22" height="13" rx="2" fill="#27303F" />
          <circle cx="20.5" cy="17.5" r="4.8" fill="#D9473A" stroke="#FDECEA" strokeWidth="1" />
          <circle cx="20.5" cy="17.5" r="2" fill="#F59E0B" />
          <circle cx="31" cy="17.5" r="3" fill="#475569" />
          {/* Silver kitchen sink */}
          <rect
            x="41"
            y="12"
            width="16"
            height="11"
            rx="2"
            fill="#CBD5E1"
            stroke="#64748B"
            strokeWidth="1"
          />
          <circle cx="49" cy="17.5" r="1.6" fill="#475569" />
          {/* Silver refrigerator on right */}
          <rect
            x="66"
            y="9"
            width="14"
            height="24"
            rx="3"
            fill="#DCE3EA"
            stroke="#525A65"
            strokeWidth="1.3"
          />
          <line x1="66" y1="19" x2="80" y2="19" stroke="#64748B" strokeWidth="1.1" />
          {/* Prep island table */}
          <rect
            x="24"
            y="33"
            width="32"
            height="13"
            rx="3"
            fill="#D4A373"
            stroke="#7C5128"
            strokeWidth="1.2"
          />
          <circle cx="34" cy="39.5" r="3.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
          <circle cx="46" cy="39.5" r="3.5" fill="#FEF5DC" stroke="#E59E1A" strokeWidth="1" />
        </g>
      );
    case "tank":
      return (
        <g transform={`translate(${x} ${y})`}>
          {/* Steel scaffold shadow & crossbeams */}
          <rect
            x="20"
            y="10"
            width="48"
            height="36"
            rx="4"
            fill="#DCECF9"
            opacity="0.55"
            stroke="#93C5FD"
            strokeWidth="1"
          />
          <line x1="24" y1="12" x2="64" y2="44" stroke="#64748B" strokeWidth="2" />
          <line x1="64" y1="12" x2="24" y2="44" stroke="#64748B" strokeWidth="2" />
          {/* Royal-blue GeePee overhead water tank */}
          <circle cx="44" cy="28" r="17" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1.8" />
          <circle
            cx="44"
            cy="28"
            r="12.5"
            fill="#3B82F6"
            stroke="#93C5FD"
            strokeWidth="1"
            strokeDasharray="3 2"
          />
          <circle cx="44" cy="28" r="5" fill="#1E3A8A" />
          <circle cx="42" cy="26" r="1.8" fill="#DBEAFE" />
          {/* PVC water pipes */}
          <path d="M61 28h14M13 28h14" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case "lounge":
      return (
        <g transform={`translate(${x} ${y})`}>
          {/* Woven Ankara emerald & gold rug */}
          <rect
            x="18"
            y="16"
            width="52"
            height="28"
            rx="4"
            fill="#E3F2EA"
            stroke="#0A7B4C"
            strokeWidth="1.3"
          />
          <path
            d="M24 30l6-6 6 6-6 6-6-6Zm14 0l6-6 6 6-6 6-6-6Zm14 0l6-6 6 6-6 6-6-6Z"
            fill="#E8B021"
            opacity="0.45"
          />
          {/* Plush sofa along top */}
          <rect
            x="16"
            y="7"
            width="56"
            height="14"
            rx="5"
            fill="#B85216"
            stroke="#6B2D0C"
            strokeWidth="1.3"
          />
          <rect x="20" y="9" width="15" height="9" rx="2.5" fill="#D97736" />
          <rect x="37" y="9" width="15" height="9" rx="2.5" fill="#D97736" />
          <rect x="54" y="9" width="15" height="9" rx="2.5" fill="#D97736" />
          {/* Wooden coffee table */}
          <rect
            x="31"
            y="25"
            width="26"
            height="11"
            rx="3"
            fill="#8C5332"
            stroke="#4E2B17"
            strokeWidth="1.2"
          />
          <circle cx="44" cy="30.5" r="2.2" fill="#FEF5DC" />
        </g>
      );
    case "corridor":
      return (
        <g transform={`translate(${x} ${y})`}>
          {/* Runner carpet down the hallway */}
          <rect
            x="14"
            y="21"
            width="60"
            height="14"
            rx="3"
            fill="#F6E5D4"
            stroke="#C28550"
            strokeWidth="1.2"
          />
          <rect x="18" y="24" width="52" height="8" rx="1.5" fill="#E8B021" opacity="0.32" />
          {/* Potted plant & wall bench */}
          <rect
            x="28"
            y="9"
            width="32"
            height="7"
            rx="2"
            fill="#D4A373"
            stroke="#7C5128"
            strokeWidth="1.1"
          />
          <circle cx="15" cy="13" r="5" fill="#0A7B4C" opacity="0.82" />
          <circle cx="73" cy="43" r="5" fill="#0A7B4C" opacity="0.82" />
        </g>
      );
    case "store":
      return (
        <g transform={`translate(${x} ${y})`}>
          {/* Heavy wooden supply shelves */}
          <rect
            x="10"
            y="8"
            width="68"
            height="10"
            rx="2"
            fill="#A67C52"
            stroke="#5C3D22"
            strokeWidth="1.2"
          />
          {/* Stacked boxes & Nigerian rice sacks */}
          <rect
            x="13"
            y="22"
            width="18"
            height="14"
            rx="2.5"
            fill="#E3C49A"
            stroke="#7C5128"
            strokeWidth="1.2"
          />
          <line x1="13" y1="29" x2="31" y2="29" stroke="#7C5128" strokeWidth="1" />
          <rect
            x="35"
            y="25"
            width="16"
            height="14"
            rx="6"
            fill="#F8F5EE"
            stroke="#94A3B8"
            strokeWidth="1.3"
          />
          <line x1="39" y1="32" x2="47" y2="32" stroke="#0A7B4C" strokeWidth="1.8" />
          {/* Red metal toolbox */}
          <rect
            x="56"
            y="24"
            width="20"
            height="13"
            rx="2.5"
            fill="#D9473A"
            stroke="#7F1D1D"
            strokeWidth="1.2"
          />
          <rect x="62" y="21" width="8" height="3" rx="1" fill="#101418" />
        </g>
      );
    case "laundry":
      return (
        <g transform={`translate(${x} ${y})`}>
          {/* Twin washing machines */}
          <rect
            x="14"
            y="10"
            width="22"
            height="22"
            rx="3"
            fill="#FFFFFF"
            stroke="#64748B"
            strokeWidth="1.4"
          />
          <circle cx="25" cy="22" r="6.5" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.6" />
          <circle cx="23.5" cy="20.5" r="2" fill="#E0F2FE" />
          <rect
            x="40"
            y="10"
            width="22"
            height="22"
            rx="3"
            fill="#FFFFFF"
            stroke="#64748B"
            strokeWidth="1.4"
          />
          <circle cx="51" cy="22" r="6.5" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.6" />
          {/* Wicker laundry basket */}
          <ellipse
            cx="72"
            cy="26"
            rx="8"
            ry="10"
            fill="#E6C79C"
            stroke="#8C5332"
            strokeWidth="1.3"
          />
          <ellipse cx="72" cy="25" rx="5" ry="6" fill="#FCEBF1" />
        </g>
      );
    case "books":
      return (
        <g transform={`translate(${x} ${y})`}>
          {/* Colourful lined bookcase */}
          <rect
            x="12"
            y="8"
            width="64"
            height="11"
            rx="2"
            fill="#7C5128"
            stroke="#3F2612"
            strokeWidth="1.2"
          />
          <rect x="16" y="10" width="6" height="7" fill="#D9473A" />
          <rect x="23" y="10" width="5" height="7" fill="#E8B021" />
          <rect x="29" y="10" width="6" height="7" fill="#0A7B4C" />
          <rect x="38" y="10" width="6" height="7" fill="#2563EB" />
          <rect x="46" y="10" width="7" height="7" fill="#A61E4D" />
          <rect x="56" y="10" width="6" height="7" fill="#14777C" />
          {/* Study desk with open book & lamp */}
          <rect
            x="20"
            y="25"
            width="48"
            height="18"
            rx="3"
            fill="#E8D8C3"
            stroke="#8C6D4B"
            strokeWidth="1.3"
          />
          <rect
            x="33"
            y="29"
            width="18"
            height="10"
            rx="1"
            fill="#FFFFFF"
            stroke="#94A3B8"
            strokeWidth="1"
          />
          <line x1="42" y1="29" x2="42" y2="39" stroke="#94A3B8" strokeWidth="1" />
          <circle cx="60" cy="31" r="4" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1.2" />
        </g>
      );
    case "medbay":
      return (
        <g transform={`translate(${x} ${y})`}>
          <rect
            x="16"
            y="11"
            width="56"
            height="32"
            rx="6"
            fill="#E6F5EE"
            stroke="#0A7B4C"
            strokeWidth="1.5"
          />
          <rect
            x="24"
            y="17"
            width="26"
            height="20"
            rx="3"
            fill="#FFFFFF"
            stroke="#0A7B4C"
            strokeWidth="1.2"
          />
          <path d="M35 21h4v4h4v4h-4v4h-4v-4h-4v-4h4v-4Z" fill="#0A7B4C" />
          <rect x="55" y="17" width="12" height="18" rx="2" fill="#0F172A" />
          <path d="M57 26h2l1.5-4 2 7 1.5-3h2" stroke="#34D399" strokeWidth="1.3" fill="none" />
        </g>
      );
    case "engine":
      return (
        <g transform={`translate(${x} ${y})`}>
          <rect
            x="12"
            y="12"
            width="64"
            height="30"
            rx="6"
            fill="#DCEFF0"
            stroke="#14777C"
            strokeWidth="1.4"
          />
          <circle cx="30" cy="27" r="10.5" fill="#14777C" stroke="#0F172A" strokeWidth="1.3" />
          <circle cx="30" cy="27" r="5" fill="#FDE047" />
          <circle cx="58" cy="27" r="10.5" fill="#14777C" stroke="#0F172A" strokeWidth="1.3" />
          <circle cx="58" cy="27" r="5" fill={accent} />
          <line x1="40.5" y1="27" x2="47.5" y2="27" stroke="#0F172A" strokeWidth="3" />
        </g>
      );
    case "lab":
      return (
        <g transform={`translate(${x} ${y})`}>
          <rect
            x="14"
            y="13"
            width="60"
            height="26"
            rx="4"
            fill="#F1F5F9"
            stroke="#64748B"
            strokeWidth="1.3"
          />
          <circle cx="28" cy="26" r="6" fill="#34D399" stroke="#065F46" strokeWidth="1.3" />
          <circle cx="44" cy="26" r="6" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.3" />
          <circle cx="60" cy="26" r="6" fill="#FBBF24" stroke="#92400E" strokeWidth="1.3" />
        </g>
      );
    case "airlock":
      return (
        <g transform={`translate(${x} ${y})`}>
          <rect
            x="16"
            y="11"
            width="56"
            height="32"
            rx="6"
            fill="#E2E8F0"
            stroke="#475569"
            strokeWidth="1.5"
          />
          <circle cx="44" cy="27" r="12" fill="#CBD5E1" stroke="#334155" strokeWidth="2" />
          <path d="M36 27h16M44 19v16" stroke="#475569" strokeWidth="2" />
          <rect x="19" y="14" width="6" height="26" rx="1.5" fill="#FACC15" />
          <rect x="63" y="14" width="6" height="26" rx="1.5" fill="#FACC15" />
        </g>
      );
    case "fountain":
      return (
        <g transform={`translate(${x} ${y})`}>
          <circle cx="44" cy="27" r="17" fill="#E6F4F4" stroke="#14777C" strokeWidth="1.6" />
          <circle
            cx="44"
            cy="27"
            r="11"
            fill="#7DD3FC"
            opacity="0.65"
            stroke="#0284C7"
            strokeWidth="1.2"
          />
          <circle cx="44" cy="27" r="4" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.2" />
          <circle cx="17" cy="14" r="6" fill="#168A57" opacity="0.82" />
          <circle cx="71" cy="40" r="6" fill="#168A57" opacity="0.82" />
        </g>
      );
    case "hearth":
      return (
        <g transform={`translate(${x} ${y})`}>
          <rect
            x="18"
            y="8"
            width="52"
            height="12"
            rx="3"
            fill="#7C5128"
            stroke="#3F2612"
            strokeWidth="1.3"
          />
          <ellipse cx="44" cy="19" rx="11" ry="5" fill="#F97316" opacity="0.85" />
          <ellipse cx="44" cy="19" rx="6" ry="3" fill="#FDE047" />
          <rect
            x="22"
            y="25"
            width="44"
            height="18"
            rx="4"
            fill="#FCEBF1"
            stroke="#A61E4D"
            strokeWidth="1.2"
          />
        </g>
      );
  }
}

/** Room center point in 600×420 SVG space. */
function centerOf(r: MoleRoomDef): [number, number] {
  return [r.x + r.w / 2, r.y + r.h / 2];
}

/** Deterministic neat slot offsets for up to 8 full-accessory characters inside a room. */
const OCCUPANT_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [-40, 16],
  [2, 16],
  [-40, -14],
  [2, -14],
  [44, -14],
  [-20, 30],
  [24, 30],
  [44, 24],
];

/** Mini expressive character token ON THE MAP showing each player's actual accessory! */
function MapCharacterAccessory({ id, color }: { id: string; color: string }) {
  switch (id) {
    case "cap":
      return (
        <g>
          <path d="M-6 -4C-5 -9.5 5 -9.5 6 -4Z" fill={color} stroke="#101418" strokeWidth="1" />
          <path d="M-7.5 -4h15.5" stroke="#101418" strokeWidth="1.7" strokeLinecap="round" />
        </g>
      );
    case "glasses":
      return (
        <g stroke="#101418" strokeWidth="1.1" fill="#FFFFFF" fillOpacity="0.55">
          <rect x="-5.2" y="-3" width="4.4" height="3.2" rx="1" />
          <rect x="0.8" y="-3" width="4.4" height="3.2" rx="1" />
        </g>
      );
    case "gele":
      return (
        <path
          d="M-6.8 -3.2C-8 -9.5 -3 -11 0 -10C3 -11 8 -9.5 6.8 -3.2C3.5 -5 -3.5 -5 -6.8 -3.2Z"
          fill={color}
          stroke="#101418"
          strokeWidth="1"
        />
      );
    case "headphones":
      return (
        <g>
          <path d="M-7 -1.5C-7 -8.5 7 -8.5 7 -1.5" stroke="#101418" strokeWidth="1.8" fill="none" />
          <rect
            x="-8.6"
            y="-3.5"
            width="3"
            height="5"
            rx="1.2"
            fill={color}
            stroke="#101418"
            strokeWidth="0.9"
          />
          <rect
            x="5.6"
            y="-3.5"
            width="3"
            height="5"
            rx="1.2"
            fill={color}
            stroke="#101418"
            strokeWidth="0.9"
          />
        </g>
      );
    case "bucket":
      return (
        <g>
          <path d="M-5 -4.2l1-4.5h8l1 4.5Z" fill={color} stroke="#101418" strokeWidth="1" />
          <path
            d="M-7.5 -3.5c4-1.2 11-1.2 15 0"
            stroke={color}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M-7.5 -3.5c4-1.2 11-1.2 15 0"
            stroke="#101418"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
        </g>
      );
    case "crown":
      return (
        <path
          d="M-5.5 -4.5l1.2-4.8L-1.8 -6.5L0 -10.2L1.8 -6.5L4.3 -9.3L5.5 -4.5Z"
          fill="#E8B021"
          stroke="#101418"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      );
    case "scarf":
      return (
        <rect
          x="-6"
          y="4.2"
          width="12"
          height="3.6"
          rx="1.6"
          fill="#E8B021"
          stroke="#101418"
          strokeWidth="0.9"
        />
      );
    default:
      return (
        <rect
          x="-5.8"
          y="-3.4"
          width="11.6"
          height="3.8"
          rx="1.9"
          fill={color}
          stroke="#101418"
          strokeWidth="1"
        />
      );
  }
}

/**
 * Illustrated 2.5D studio architectural diorama floorplan for all 4 maps of The Mole.
 * Features textured floors, rich multi-layer room interiors, full accessory-wearing character
 * tokens, guided objective arrows, auto-step taps on ANY room, Fog of War, Blackout & CCTV frames.
 */
export function FloorplanMap({
  view,
  seats,
  avatars,
  you,
  canMove,
  guideRoomId = null,
  destinationRoomId = null,
  onMove,
  onVent,
  onTapDistantRoom,
  onTapCurrentAction,
}: Props) {
  const map = getMoleMap(view.mapId);
  const pal = MAP_PALETTE[view.mapId];
  const myRoomDef = view.myRoom ? map.rooms.find((r) => r.id === view.myRoom) : null;
  const visibleSet = new Set(view.visibleRooms);
  const isMole = view.myRole !== null && isMoleTeam(view.myRole);
  const isGhost = you !== "spectator" && !view.myAlive;
  const blackout = view.sabotage?.kind === "blackout";
  const lockedRoom = view.sabotage?.kind === "lock" ? view.sabotage.targetRoom : null;
  const isMyRoomLocked = !isGhost && lockedRoom !== null && view.myRoom === lockedRoom;

  const taskRoomSet = new Set(view.myTasks.filter((t) => !t.done).map((t) => t.room));
  const ventTargets =
    isMole && view.myAlive && view.myRoom
      ? new Set(ventTargetsFor(map, view.myRoom).map((r) => r.id))
      : new Set<string>();

  // Guided next-step room toward either user's tapped destination or the nearest objective!
  const targetForTrail = destinationRoomId ?? guideRoomId;
  const guidedStepId =
    view.myRoom && targetForTrail && targetForTrail !== view.myRoom
      ? nextStepToward(map, view.myRoom, targetForTrail, isGhost ? null : lockedRoom)
      : null;

  // Deduplicated hallway edges between adjacent rooms
  const corridors: Array<{ id: string; a: MoleRoomDef; b: MoleRoomDef }> = [];
  const seenEdges = new Set<string>();
  for (const rm of map.rooms) {
    for (const nbId of rm.neighbors) {
      const key = [rm.id, nbId].sort().join("--");
      if (seenEdges.has(key)) continue;
      seenEdges.add(key);
      const nb = map.rooms.find((r) => r.id === nbId);
      if (nb) corridors.push({ id: key, a: rm, b: nb });
    }
  }

  // Group visible occupants by room
  const occupantsByRoom = new Map<string, typeof view.visibleOccupants>();
  for (const occ of view.visibleOccupants) {
    const arr = occupantsByRoom.get(occ.room) ?? [];
    arr.push(occ);
    occupantsByRoom.set(occ.room, arr);
  }

  return (
    <div className="tile relative overflow-hidden p-1.5 sm:p-2.5">
      <svg
        viewBox="0 0 600 420"
        className="h-auto w-full select-none"
        role="img"
        aria-label={`${map.name} illustrated 2.5D floorplan map`}
      >
        <defs>
          {/* Warm architectural tiles (Lagos Compound) */}
          <pattern id="mole-tile-warm" width="20" height="20" patternUnits="userSpaceOnUse">
            <rect width="20" height="20" fill="#FDF9F0" />
            <path d="M20 0H0v20" fill="none" stroke="#EFE6D5" strokeWidth="0.8" />
          </pattern>
          {/* Crisp campus tiles (Campus Hostel) */}
          <pattern id="mole-tile-cool" width="22" height="22" patternUnits="userSpaceOnUse">
            <rect width="22" height="22" fill="#F8FAFD" />
            <path d="M22 0H0v22" fill="none" stroke="#E4ECF6" strokeWidth="0.8" />
          </pattern>
          {/* Orbital deck plating (Outpost 9) */}
          <pattern id="mole-tile-tech" width="24" height="24" patternUnits="userSpaceOnUse">
            <rect width="24" height="24" fill="#F4FAFA" />
            <path d="M24 0H0v24" fill="none" stroke="#D9ECEE" strokeWidth="0.9" />
            <circle cx="4" cy="4" r="0.9" fill="#B6D4D8" />
          </pattern>
          {/* Herringbone parquet (Grand Manor) */}
          <pattern id="mole-tile-wood" width="24" height="12" patternUnits="userSpaceOnUse">
            <rect width="24" height="12" fill="#FAF5EC" />
            <path d="M0 6h24M12 0v6M0 6v6" fill="none" stroke="#ECE0CE" strokeWidth="0.9" />
          </pattern>
          {/* Outer compound garden grid */}
          <pattern id="mole-ground-grid" width="28" height="28" patternUnits="userSpaceOnUse">
            <path
              d="M28 0H0v28"
              fill="none"
              stroke={pal.groundGrid}
              strokeWidth="0.7"
              opacity="0.65"
            />
          </pattern>
        </defs>

        {/* Sunlit architectural grounds backdrop */}
        <rect x="0" y="0" width="600" height="420" rx="16" fill={pal.ground} />
        <rect x="0" y="0" width="600" height="420" rx="16" fill="url(#mole-ground-grid)" />

        {/* Subtle decorative compound hedges / corner landscaping */}
        <g opacity="0.45" pointerEvents="none">
          <circle cx="12" cy="12" r="14" fill="#0A7B4C" />
          <circle cx="588" cy="12" r="14" fill="#0A7B4C" />
          <circle cx="12" cy="408" r="14" fill="#0A7B4C" />
          <circle cx="588" cy="408" r="14" fill="#0A7B4C" />
        </g>

        {/* Hallway corridors connecting rooms */}
        {corridors.map(({ id, a, b }) => {
          const [x1, y1] = centerOf(a);
          const [x2, y2] = centerOf(b);
          const blocked = lockedRoom !== null && (a.id === lockedRoom || b.id === lockedRoom);
          const isGuidedCorridor =
            view.myRoom !== null &&
            guidedStepId !== null &&
            ((a.id === view.myRoom && b.id === guidedStepId) ||
              (b.id === view.myRoom && a.id === guidedStepId));
          const activeStep =
            view.myRoom !== null &&
            ((a.id === view.myRoom && myRoomDef?.neighbors.includes(b.id)) ||
              (b.id === view.myRoom && myRoomDef?.neighbors.includes(a.id)));
          const mx = (x1 + x2) / 2;
          const my = (y1 + y2) / 2;

          return (
            <g key={id}>
              {/* Corridor outer wall frame */}
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={blocked ? "#B92B27" : isGuidedCorridor ? "#0A7B4C" : pal.trim}
                strokeWidth="26"
                strokeLinecap="round"
              />
              {/* Corridor tiled interior */}
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={
                  blocked
                    ? "#FDECEA"
                    : isGuidedCorridor
                      ? "#D6F5E6"
                      : activeStep
                        ? "#FFFFFF"
                        : pal.corridor
                }
                strokeWidth="18"
                strokeLinecap="round"
              />
              {/* Red shutter gate on locked doorway */}
              {blocked ? (
                <g transform={`translate(${mx} ${my})`}>
                  <rect x="-11" y="-11" width="22" height="22" rx="5" fill="#B92B27" />
                  <path
                    d="M-4 -1v-3a4 4 0 0 1 8 0v3M-5 -1h10v7H-5Z"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="1.7"
                    strokeLinejoin="round"
                  />
                </g>
              ) : null}
            </g>
          );
        })}

        {/* Mole-only secret shortcut dashed arcs */}
        {isMole && view.myAlive
          ? ([0, 1] as const).map((grp) => {
              const rooms = map.rooms.filter((r) => r.ventGroup === grp);
              return rooms.map((r, idx) => {
                const next = rooms[(idx + 1) % rooms.length];
                if (!next) return null;
                const [x1, y1] = centerOf(r);
                const [x2, y2] = centerOf(next);
                return (
                  <line
                    key={`vent-${grp}-${r.id}`}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#A61E4D"
                    strokeWidth="2.2"
                    strokeDasharray="6 5"
                    opacity="0.45"
                  />
                );
              });
            })
          : null}

        {/* 9 Architectural 2.5D Illustrated Rooms */}
        {map.rooms.map((rm) => {
          const isHere = view.myRoom === rm.id;
          const isVisible = visibleSet.has(rm.id);
          const isNeighbor = !!myRoomDef?.neighbors.includes(rm.id);
          const isBlocked = !isGhost && (isMyRoomLocked || lockedRoom === rm.id);
          const canWalkHere = canMove && isNeighbor && !isBlocked;
          const canVentHere = canMove && ventTargets.has(rm.id);
          // Even distant rooms are tappable — auto-steps 1 corridor toward them!
          const distantStep =
            canMove && !isHere && !canWalkHere && !canVentHere && view.myRoom && onTapDistantRoom
              ? nextStepToward(map, view.myRoom, rm.id, isGhost ? null : lockedRoom)
              : null;
          const canTapDistant = !!distantStep && !isMyRoomLocked;
          const hasCurrentAction = isHere && !!onTapCurrentAction;
          const clickable = canWalkHere || canVentHere || canTapDistant || hasCurrentAction;

          const hasTask = taskRoomSet.has(rm.id);
          const isGuidedNext = guidedStepId === rm.id && canWalkHere;
          const isDestination = destinationRoomId === rm.id && !isHere;
          const isUnfixedCrisis =
            view.sabotage?.kind === "crisis" &&
            map.crisisRooms.includes(rm.id) &&
            !view.sabotage.fixedNodes.includes(rm.id);
          const isBlackoutTarget = blackout && rm.id === map.powerRoom;
          const isWatched = view.camsActive && map.cctvRooms.includes(rm.id);
          const isCctvPeekingHere = view.myOnCams && map.cctvRooms.includes(rm.id) && !isHere;
          const hasVisualBurst = view.visualAlerts.some((v) => v.room === rm.id);
          const [cx, cy] = centerOf(rm);

          const handleRoomClick = () => {
            if (canWalkHere) onMove(rm.id);
            else if (canVentHere) onVent(rm.id);
            else if (canTapDistant && distantStep && onTapDistantRoom) {
              onTapDistantRoom(rm.id, distantStep);
            } else if (hasCurrentAction && onTapCurrentAction) {
              onTapCurrentAction();
            }
          };

          return (
            <g
              key={rm.id}
              onClick={handleRoomClick}
              className={clickable ? "cursor-pointer" : ""}
              role={clickable ? "button" : undefined}
              tabIndex={clickable ? 0 : undefined}
              aria-label={
                canWalkHere
                  ? `Walk to ${rm.name}`
                  : canVentHere
                    ? `Secret shortcut to ${rm.name}`
                    : canTapDistant
                      ? `Walk toward ${rm.name}`
                      : rm.name
              }
              onKeyDown={(e) => {
                if (clickable && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  handleRoomClick();
                }
              }}
            >
              {/* 2.5D extruded exterior wall depth base */}
              <rect
                x={rm.x}
                y={rm.y + 6}
                width={rm.w}
                height={rm.h}
                rx="13"
                fill={isHere ? map.accent : pal.trim}
                opacity={isHere ? 0.42 : 0.85}
              />

              {/* Room floor slab with textured architectural tiles */}
              <rect
                x={rm.x}
                y={rm.y}
                width={rm.w}
                height={rm.h}
                rx="13"
                fill={
                  isUnfixedCrisis || isBlackoutTarget
                    ? "#FDECEA"
                    : isVisible
                      ? pal.floorPattern
                      : "#E8ECE7"
                }
                stroke={
                  isUnfixedCrisis || isBlackoutTarget
                    ? "#DC4C3E"
                    : isHere
                      ? map.accent
                      : isGuidedNext
                        ? "#0A7B4C"
                        : canWalkHere
                          ? "#168A57"
                          : canVentHere
                            ? "#A61E4D"
                            : isDestination
                              ? "#E59E1A"
                              : pal.trim
                }
                strokeWidth={
                  isHere || isUnfixedCrisis || isGuidedNext ? 3.2 : clickable ? 2.1 : 1.5
                }
                strokeDasharray={
                  canVentHere && !canWalkHere ? "6 3" : isDestination ? "5 3" : undefined
                }
              />

              {/* Soft inner wall bevel highlight */}
              <rect
                x={rm.x + 2}
                y={rm.y + 2}
                width={rm.w - 4}
                height={rm.h - 4}
                rx="11"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.2"
                opacity={isVisible ? 0.72 : 0.35}
                pointerEvents="none"
              />

              {/* Multi-layer architectural room furniture & prop art */}
              <g opacity={isVisible ? 1 : 0.72} pointerEvents="none">
                <RoomPropArt prop={rm.prop} cx={cx} cy={cy + 2} accent={map.accent} />
              </g>

              {/* Crisp Room Title Pill (top-left) */}
              <g transform={`translate(${rm.x + 8} ${rm.y + 7})`} pointerEvents="none">
                <rect
                  width={Math.max(54, rm.short.length * 7.2 + 16)}
                  height="18"
                  rx="9"
                  fill={isHere ? map.accent : "#FFFFFF"}
                  fillOpacity={isHere ? 0.96 : 0.92}
                  stroke={isHere ? map.accent : pal.trim}
                  strokeWidth="1"
                />
                <text
                  x="8"
                  y="12.5"
                  fontSize="10.5"
                  fontWeight="800"
                  fill={isHere ? "#FFFFFF" : "#101418"}
                  fontFamily="var(--font-display), system-ui, sans-serif"
                >
                  {rm.short}
                </text>
              </g>

              {/* CCTV live camera corner brackets when actively viewing Security CCTV! */}
              {isCctvPeekingHere ? (
                <g stroke="#DC4C3E" strokeWidth="2.2" fill="none" pointerEvents="none">
                  <path d={`M${rm.x + 6} ${rm.y + 18}V${rm.y + 6}H${rm.x + 18}`} />
                  <path d={`M${rm.x + rm.w - 18} ${rm.y + 6}H${rm.x + rm.w - 6}V${rm.y + 18}`} />
                  <path d={`M${rm.x + 6} ${rm.y + rm.h - 18}V${rm.y + rm.h - 6}H${rm.x + 18}`} />
                  <path
                    d={`M${rm.x + rm.w - 18} ${rm.y + rm.h - 6}H${rm.x + rm.w - 6}V${rm.y + rm.h - 18}`}
                  />
                </g>
              ) : null}

              {/* Top-right objective / status badges */}
              {hasTask && !isUnfixedCrisis && !isBlackoutTarget ? (
                <g transform={`translate(${rm.x + rm.w - 48} ${rm.y + 7})`}>
                  <rect
                    width="40"
                    height="18"
                    rx="9"
                    fill="#E59E1A"
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                  />
                  <text
                    x="20"
                    y="12.5"
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="900"
                    fill="#101418"
                  >
                    TASK!
                  </text>
                </g>
              ) : null}

              {isUnfixedCrisis || isBlackoutTarget ? (
                <g transform={`translate(${rm.x + rm.w - 46} ${rm.y + 7})`}>
                  <rect
                    width="38"
                    height="18"
                    rx="9"
                    fill="#B92B27"
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                  />
                  <text
                    x="19"
                    y="12.5"
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="900"
                    fill="#FFFFFF"
                  >
                    FIX!
                  </text>
                </g>
              ) : null}

              {isWatched && !isUnfixedCrisis && !isBlackoutTarget ? (
                <g transform={`translate(${rm.x + rm.w - 38} ${rm.y + rm.h - 21})`}>
                  <rect width="31" height="14" rx="7" fill="#101418" fillOpacity="0.88" />
                  <circle cx="7" cy="7" r="2.6" fill="#EF4444" />
                  <text x="12.5" y="10" fontSize="7.2" fontWeight="800" fill="#FFFFFF">
                    CAM
                  </text>
                </g>
              ) : null}

              {/* Mole shortcut metal grate hatch */}
              {isMole && rm.ventGroup !== undefined ? (
                <g transform={`translate(${rm.x + 8} ${rm.y + rm.h - 22})`}>
                  <rect
                    width="20"
                    height="14"
                    rx="3.5"
                    fill={canVentHere ? "#A61E4D" : "#FCEBF1"}
                    stroke="#A61E4D"
                    strokeWidth="1.4"
                  />
                  <line
                    x1="4.5"
                    y1="4.5"
                    x2="15.5"
                    y2="4.5"
                    stroke={canVentHere ? "#FFFFFF" : "#A61E4D"}
                    strokeWidth="1.4"
                  />
                  <line
                    x1="4.5"
                    y1="9.5"
                    x2="15.5"
                    y2="9.5"
                    stroke={canVentHere ? "#FFFFFF" : "#A61E4D"}
                    strokeWidth="1.4"
                  />
                </g>
              ) : null}

              {/* Clear Walk / Guided Step / Shortcut CTA pill at bottom center */}
              {canWalkHere ? (
                <g transform={`translate(${cx - (isGuidedNext ? 34 : 26)} ${rm.y + rm.h - 21})`}>
                  <rect
                    width={isGuidedNext ? 68 : 52}
                    height="16"
                    rx="8"
                    fill={isGuidedNext ? "#0A7B4C" : "#15803D"}
                    stroke="#FFFFFF"
                    strokeWidth="1.2"
                  />
                  <text
                    x={isGuidedNext ? 34 : 26}
                    y="11"
                    textAnchor="middle"
                    fontSize="8.2"
                    fontWeight="900"
                    fill="#FFFFFF"
                  >
                    {isGuidedNext ? "GO HERE →" : "WALK →"}
                  </text>
                </g>
              ) : canVentHere ? (
                <g transform={`translate(${cx - 31} ${rm.y + rm.h - 21})`}>
                  <rect
                    width="62"
                    height="16"
                    rx="8"
                    fill="#A61E4D"
                    stroke="#FFFFFF"
                    strokeWidth="1.2"
                  />
                  <text
                    x="31"
                    y="11"
                    textAnchor="middle"
                    fontSize="8"
                    fontWeight="900"
                    fill="#FFFFFF"
                  >
                    SHORTCUT
                  </text>
                </g>
              ) : null}

              {/* Visual Task proof burst */}
              {hasVisualBurst ? (
                <g transform={`translate(${cx - 36} ${cy - 26})`}>
                  <rect
                    width="72"
                    height="17"
                    rx="8.5"
                    fill="#0A7B4C"
                    stroke="#FFFFFF"
                    strokeWidth="1.3"
                  />
                  <text
                    x="36"
                    y="11.5"
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="900"
                    fill="#FFFFFF"
                  >
                    ★ CLEAR!
                  </text>
                </g>
              ) : null}

              {/* Soft Fog of War veil (darkened smoothly during NEPA Blackout) */}
              {!isVisible ? (
                <rect
                  x={rm.x}
                  y={rm.y}
                  width={rm.w}
                  height={rm.h}
                  rx="13"
                  fill={blackout && !isMole ? "#101418" : "#94A39B"}
                  opacity={blackout && !isMole ? 0.52 : 0.2}
                  pointerEvents="none"
                />
              ) : null}

              {/* Knocked-out bodies inside visible rooms (positioned cleanly on the right) */}
              {view.visibleBodies
                .filter((b) => b.room === rm.id)
                .map((b, bi) => {
                  const bx = cx + 48 - bi * 32;
                  const by = cy + 6;
                  return (
                    <g key={`body-${b.seat}`} transform={`translate(${bx} ${by})`}>
                      <circle r="14" fill="#FDECEA" stroke="#B92B27" strokeWidth="2.2" />
                      <path
                        d="M-5 -5l10 10M5 -5l-10 10"
                        stroke="#B92B27"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                      <rect x="-26" y="12" width="52" height="13" rx="6.5" fill="#B92B27" />
                      <text
                        x="0"
                        y="21"
                        textAnchor="middle"
                        fontSize="7.6"
                        fontWeight="900"
                        fill="#FFFFFF"
                      >
                        REPORT!
                      </text>
                    </g>
                  );
                })}
            </g>
          );
        })}

        {/* Animated smooth-walking FULL-ACCESSORY character tokens inside visible rooms */}
        {Array.from(occupantsByRoom.entries()).flatMap(([roomId, occs]) => {
          const rm = map.rooms.find((r) => r.id === roomId);
          if (!rm) return [];
          const [cx, cy] = centerOf(rm);
          return occs.map((occ, idx) => {
            const [ox, oy] = OCCUPANT_OFFSETS[idx % OCCUPANT_OFFSETS.length] ?? [0, 14];
            const tx = cx + ox;
            const ty = cy + oy;
            const avIdx = avatars[occ.seat] ?? occ.seat;
            const av = MOLE_AVATARS[avIdx % MOLE_AVATARS.length] ?? MOLE_AVATARS[0];
            const color = av?.color ?? "#A61E4D";
            const soft = av?.soft ?? "#FCEBF1";
            const accId = av?.id ?? "cap";
            const isMe = occ.seat === you;
            const isFellow = view.fellowMoles.includes(occ.seat);
            const label = seatName(seats, occ.seat).slice(0, 9);

            return (
              <g
                key={`occ-${occ.seat}`}
                style={{
                  transform: `translate(${tx}px, ${ty}px)`,
                  transition: "transform 650ms cubic-bezier(0.2, 0.85, 0.25, 1)",
                }}
                pointerEvents="none"
              >
                {/* Ground shadow */}
                <ellipse cx="0" cy="14" rx="12" ry="4.2" fill="#101418" opacity="0.2" />
                {/* Active selection / fellow Mole / Guard Shield ring */}
                {isMe || isFellow || occ.shielded ? (
                  <circle
                    cx="0"
                    cy="0"
                    r="16.5"
                    fill="none"
                    stroke={occ.shielded ? "#14777C" : isFellow ? "#A61E4D" : "#0A7B4C"}
                    strokeWidth="2.4"
                    strokeDasharray={occ.shielded ? "3 2" : undefined}
                  />
                ) : null}
                {/* Studio character medallion */}
                <circle
                  cx="0"
                  cy="0"
                  r="13.5"
                  fill={soft}
                  stroke={color}
                  strokeWidth="2.2"
                  opacity={occ.alive ? 1 : 0.45}
                />
                {/* Shoulders */}
                <path
                  d="M-8.5 10.5C-7 6 -3.8 4.2 0 4.2C3.8 4.2 7 6 8.5 10.5"
                  fill={color}
                  opacity={occ.alive ? 1 : 0.5}
                />
                {/* Head */}
                <circle
                  cx="0"
                  cy="-1.2"
                  r="5.6"
                  fill="#8C5332"
                  stroke="#101418"
                  strokeWidth="1"
                  opacity={occ.alive ? 1 : 0.55}
                />
                {/* Eyes */}
                <circle cx="-1.9" cy="-1.2" r="0.95" fill="#101418" />
                <circle cx="1.9" cy="-1.2" r="0.95" fill="#101418" />
                {/* Signature character accessory rendered right on the map! */}
                <g opacity={occ.alive ? 1 : 0.55}>
                  <MapCharacterAccessory id={accId} color={color} />
                </g>
                {/* Crisp readable name pill */}
                <rect
                  x="-25"
                  y="14"
                  width="50"
                  height="12.5"
                  rx="6.25"
                  fill="#101418"
                  fillOpacity="0.86"
                />
                <text
                  x="0"
                  y="22.5"
                  textAnchor="middle"
                  fontSize="7.6"
                  fontWeight="800"
                  fill={isFellow ? "#FDA4AF" : isMe ? "#86EFAC" : "#FFFFFF"}
                >
                  {isMe ? "You" : label}
                </text>
              </g>
            );
          });
        })}
      </svg>
    </div>
  );
}
