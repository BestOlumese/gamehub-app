"use client";

import {
  getMoleMap,
  isMoleTeam,
  MOLE_AVATARS,
  ventTargetsFor,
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
  onMove: (roomId: string) => void;
  onVent: (roomId: string) => void;
};

/** Crisp daylight architectural furniture props drawn inside each room (pure inline SVG). */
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
  const x = cx - 22;
  const y = cy - 14;
  switch (prop) {
    case "bell":
      return (
        <g transform={`translate(${x} ${y})`} opacity="0.88">
          <circle cx="22" cy="15" r="14" fill="#FEF5DC" stroke="#C4840F" strokeWidth="1.6" />
          <path
            d="M16 18h12l-1.5-6a4.5 4.5 0 0 0-9 0L16 18Z"
            fill="#E8B021"
            stroke="#7C5128"
            strokeWidth="1.2"
          />
          <circle cx="22" cy="20" r="2" fill="#7C5128" />
        </g>
      );
    case "generator":
      return (
        <g transform={`translate(${x} ${y})`} opacity="0.86">
          <rect
            x="6"
            y="5"
            width="32"
            height="19"
            rx="3"
            fill="#E3E6E0"
            stroke="#525A65"
            strokeWidth="1.4"
          />
          <line x1="12" y1="9" x2="12" y2="20" stroke="#525A65" strokeWidth="1.3" />
          <line x1="17" y1="9" x2="17" y2="20" stroke="#525A65" strokeWidth="1.3" />
          <path d="M27 7l-4 7h4l-2 7 6-9h-4l2-5Z" fill="#E59E1A" />
        </g>
      );
    case "cctv":
      return (
        <g transform={`translate(${x} ${y})`} opacity="0.9">
          <rect
            x="5"
            y="4"
            width="34"
            height="20"
            rx="3"
            fill="#18202B"
            stroke="#525A65"
            strokeWidth="1.3"
          />
          <rect x="8" y="7" width="8" height="11" rx="1.2" fill="#1E56B5" opacity="0.85" />
          <rect x="18" y="7" width="8" height="11" rx="1.2" fill="#0A7B4C" opacity="0.85" />
          <rect x="28" y="7" width="8" height="11" rx="1.2" fill="#1E56B5" opacity="0.85" />
          <circle cx="34" cy="21" r="1.5" fill="#DC4C3E" />
        </g>
      );
    case "kitchen":
      return (
        <g transform={`translate(${x} ${y})`} opacity="0.85">
          <rect
            x="6"
            y="5"
            width="32"
            height="18"
            rx="3"
            fill="#F1F3EF"
            stroke="#838C97"
            strokeWidth="1.3"
          />
          <circle cx="15" cy="11" r="3.5" fill="#525A65" />
          <circle cx="29" cy="11" r="3.5" fill="#525A65" />
          <circle cx="15" cy="18" r="2.5" fill="#838C97" />
          <circle cx="29" cy="18" r="2.5" fill="#DC4C3E" opacity="0.7" />
        </g>
      );
    case "tank":
      return (
        <g transform={`translate(${x} ${y})`} opacity="0.9">
          <circle cx="22" cy="14" r="12" fill="#DCECF9" stroke="#2563EB" strokeWidth="1.6" />
          <circle cx="22" cy="14" r="6" fill="#93C5FD" opacity="0.6" />
          <path d="M16 14h12M22 8v12" stroke="#1E56B5" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      );
    case "medbay":
      return (
        <g transform={`translate(${x} ${y})`} opacity="0.9">
          <rect
            x="7"
            y="4"
            width="30"
            height="20"
            rx="4"
            fill="#E6F5EE"
            stroke="#0A7B4C"
            strokeWidth="1.4"
          />
          <path d="M19 9h6v3h3v4h-3v3h-6v-3h-3v-4h3V9Z" fill="#0A7B4C" />
        </g>
      );
    case "fountain":
      return (
        <g transform={`translate(${x} ${y})`} opacity="0.9">
          <circle cx="22" cy="14" r="13" fill="#E6F4F4" stroke="#14777C" strokeWidth="1.5" />
          <circle cx="22" cy="14" r="7" fill="#FFFFFF" stroke="#14777C" strokeWidth="1.2" />
          <circle cx="22" cy="14" r="2.5" fill="#14777C" />
        </g>
      );
    case "lounge":
      return (
        <g transform={`translate(${x} ${y})`} opacity="0.82">
          <rect
            x="6"
            y="6"
            width="32"
            height="10"
            rx="4"
            fill="#E6DFD2"
            stroke="#838C97"
            strokeWidth="1.2"
          />
          <rect x="13" y="19" width="18" height="6" rx="2" fill="#D5CBB8" />
        </g>
      );
    case "books":
      return (
        <g transform={`translate(${x} ${y})`} opacity="0.84">
          <rect
            x="7"
            y="5"
            width="30"
            height="18"
            rx="2"
            fill="#F6EFE7"
            stroke="#7C5128"
            strokeWidth="1.3"
          />
          <line x1="13" y1="5" x2="13" y2="23" stroke="#7C5128" strokeWidth="1.2" />
          <line x1="22" y1="5" x2="22" y2="23" stroke="#A61E4D" strokeWidth="1.2" />
          <line x1="30" y1="5" x2="30" y2="23" stroke="#1E56B5" strokeWidth="1.2" />
        </g>
      );
    case "engine":
      return (
        <g transform={`translate(${x} ${y})`} opacity="0.88">
          <circle cx="14" cy="14" r="7" fill="#E6F4F4" stroke="#14777C" strokeWidth="1.5" />
          <circle cx="30" cy="14" r="7" fill="#E6F4F4" stroke="#14777C" strokeWidth="1.5" />
          <circle cx="14" cy="14" r="2.5" fill={accent} />
          <circle cx="30" cy="14" r="2.5" fill={accent} />
        </g>
      );
    default:
      return (
        <g transform={`translate(${x} ${y})`} opacity="0.72">
          <rect
            x="8"
            y="6"
            width="12"
            height="10"
            rx="2"
            fill="#E3E6E0"
            stroke="#838C97"
            strokeWidth="1.1"
          />
          <rect
            x="23"
            y="11"
            width="12"
            height="11"
            rx="2"
            fill="#EEF1EC"
            stroke="#838C97"
            strokeWidth="1.1"
          />
        </g>
      );
  }
}

/** Room center point in 600×420 SVG space. */
function centerOf(r: MoleRoomDef): [number, number] {
  return [r.x + r.w / 2, r.y + r.h / 2];
}

/** Deterministic neat slot offsets for up to 8 characters inside a room. */
const OCCUPANT_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [-40, 18],
  [0, 18],
  [40, 18],
  [-40, -14],
  [40, -14],
  [-20, 32],
  [20, 32],
  [0, -18],
];

/**
 * Illustrated 2.5D studio architectural floorplan for all 4 maps of The Mole.
 * Enforces Fog of War visually, dims on NEPA Blackout, shows CCTV recording lights,
 * Mole shortcuts, interactive corridor taps, and smooth animated character movement.
 */
export function FloorplanMap({ view, seats, avatars, you, canMove, onMove, onVent }: Props) {
  const map = getMoleMap(view.mapId);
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

  // Group visible occupants by room for tidy placement
  const occupantsByRoom = new Map<string, typeof view.visibleOccupants>();
  for (const occ of view.visibleOccupants) {
    const arr = occupantsByRoom.get(occ.room) ?? [];
    arr.push(occ);
    occupantsByRoom.set(occ.room, arr);
  }

  return (
    <div className="tile relative overflow-hidden p-2 sm:p-3">
      <svg
        viewBox="0 0 600 420"
        className="h-auto w-full select-none"
        role="img"
        aria-label={`${map.name} floorplan map`}
      >
        <defs>
          <pattern id="mole-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path
              d="M 24 0 L 0 0 0 24"
              fill="none"
              stroke="#CBD1C8"
              strokeWidth="0.6"
              opacity="0.45"
            />
          </pattern>
        </defs>

        {/* Architectural drafting backdrop */}
        <rect x="0" y="0" width="600" height="420" rx="14" fill="#F4F5F2" />
        <rect x="0" y="0" width="600" height="420" rx="14" fill="url(#mole-grid)" />

        {/* Corridors connecting rooms */}
        {corridors.map(({ id, a, b }) => {
          const [x1, y1] = centerOf(a);
          const [x2, y2] = centerOf(b);
          const blocked = lockedRoom !== null && (a.id === lockedRoom || b.id === lockedRoom);
          const activeStep =
            view.myRoom !== null &&
            ((a.id === view.myRoom && myRoomDef?.neighbors.includes(b.id)) ||
              (b.id === view.myRoom && myRoomDef?.neighbors.includes(a.id)));
          return (
            <g key={id}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={blocked ? "#DC4C3E" : map.wallTint}
                strokeWidth="22"
                strokeLinecap="round"
              />
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={blocked ? "#FDECEA" : activeStep ? "#FFFFFF" : "#ECEEE9"}
                strokeWidth="15"
                strokeLinecap="round"
              />
              {blocked ? (
                <line
                  x1={(x1 + x2) / 2 - 8}
                  y1={(y1 + y2) / 2 - 8}
                  x2={(x1 + x2) / 2 + 8}
                  y2={(y1 + y2) / 2 + 8}
                  stroke="#B92B27"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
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
                    strokeWidth="2"
                    strokeDasharray="5 5"
                    opacity="0.38"
                  />
                );
              });
            })
          : null}

        {/* 9 Architectural 2.5D Rooms */}
        {map.rooms.map((rm) => {
          const isHere = view.myRoom === rm.id;
          const isVisible = visibleSet.has(rm.id);
          const isNeighbor = !!myRoomDef?.neighbors.includes(rm.id);
          const isBlocked = !isGhost && (isMyRoomLocked || lockedRoom === rm.id);
          const canWalkHere = canMove && isNeighbor && !isBlocked;
          const canVentHere = canMove && ventTargets.has(rm.id);
          const clickable = canWalkHere || canVentHere;
          const hasTask = taskRoomSet.has(rm.id);
          const isUnfixedCrisis =
            view.sabotage?.kind === "crisis" &&
            map.crisisRooms.includes(rm.id) &&
            !view.sabotage.fixedNodes.includes(rm.id);
          const isBlackoutTarget = blackout && rm.id === map.powerRoom;
          const isWatched = view.camsActive && map.cctvRooms.includes(rm.id);
          const hasVisualBurst = view.visualAlerts.some((v) => v.room === rm.id);
          const [cx, cy] = centerOf(rm);

          return (
            <g
              key={rm.id}
              onClick={() => {
                if (canWalkHere) onMove(rm.id);
                else if (canVentHere) onVent(rm.id);
              }}
              className={clickable ? "cursor-pointer" : ""}
              role={clickable ? "button" : undefined}
              tabIndex={clickable ? 0 : undefined}
              aria-label={
                canWalkHere
                  ? `Walk to ${rm.name}`
                  : canVentHere
                    ? `Shortcut to ${rm.name}`
                    : rm.name
              }
              onKeyDown={(e) => {
                if (clickable && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  if (canWalkHere) onMove(rm.id);
                  else if (canVentHere) onVent(rm.id);
                }
              }}
            >
              {/* 2.5D room wall base depth shadow */}
              <rect
                x={rm.x}
                y={rm.y + 5}
                width={rm.w}
                height={rm.h}
                rx="11"
                fill={isHere ? map.accent : map.wallTint}
                opacity={isHere ? 0.35 : 0.72}
              />

              {/* Room floor slab */}
              <rect
                x={rm.x}
                y={rm.y}
                width={rm.w}
                height={rm.h}
                rx="11"
                fill={
                  isUnfixedCrisis || isBlackoutTarget
                    ? "#FDECEA"
                    : isHere
                      ? "#FFFFFF"
                      : isVisible
                        ? map.floorTint
                        : "#E9ECE7"
                }
                stroke={
                  isUnfixedCrisis || isBlackoutTarget
                    ? "#DC4C3E"
                    : isHere
                      ? map.accent
                      : canWalkHere
                        ? "#0A7B4C"
                        : canVentHere
                          ? "#A61E4D"
                          : map.wallTint
                }
                strokeWidth={isHere || isUnfixedCrisis ? 2.8 : clickable ? 2.2 : 1.5}
                strokeDasharray={canVentHere && !canWalkHere ? "5 3" : undefined}
              />

              {/* Architectural room prop */}
              <RoomPropArt prop={rm.prop} cx={cx} cy={cy - 4} accent={map.accent} />

              {/* Room title header pill */}
              <text
                x={rm.x + 10}
                y={rm.y + 18}
                fontSize="11.5"
                fontWeight="800"
                fill={isHere ? map.accent : isVisible ? "#101418" : "#525A65"}
                fontFamily="var(--font-display), system-ui, sans-serif"
              >
                {rm.short}
              </text>

              {/* Top-right status badges: Task pin, Crisis hazard, CCTV red light, Shortcut hatch */}
              {hasTask ? (
                <g transform={`translate(${rm.x + rm.w - 22} ${rm.y + 7})`}>
                  <circle cx="7" cy="7" r="7.5" fill="#E59E1A" stroke="#FFFFFF" strokeWidth="1.5" />
                  <text
                    x="7"
                    y="10.5"
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="900"
                    fill="#101418"
                  >
                    !
                  </text>
                </g>
              ) : null}

              {isUnfixedCrisis || isBlackoutTarget ? (
                <g transform={`translate(${rm.x + rm.w - 42} ${rm.y + 7})`}>
                  <rect width="34" height="15" rx="7.5" fill="#B92B27" />
                  <text
                    x="17"
                    y="10.5"
                    textAnchor="middle"
                    fontSize="8"
                    fontWeight="800"
                    fill="#FFFFFF"
                  >
                    FIX!
                  </text>
                </g>
              ) : null}

              {isWatched && !isUnfixedCrisis && !isBlackoutTarget ? (
                <g transform={`translate(${rm.x + rm.w - 36} ${rm.y + rm.h - 19})`}>
                  <rect width="29" height="13" rx="6.5" fill="#101418" fillOpacity="0.82" />
                  <circle cx="7" cy="6.5" r="2.5" fill="#DC4C3E" />
                  <text x="12" y="9.5" fontSize="7" fontWeight="800" fill="#FFFFFF">
                    CAM
                  </text>
                </g>
              ) : null}

              {isMole && rm.ventGroup !== undefined ? (
                <g transform={`translate(${rm.x + 8} ${rm.y + rm.h - 20})`}>
                  <rect
                    width="18"
                    height="12"
                    rx="3"
                    fill={canVentHere ? "#A61E4D" : "#FCEBF1"}
                    stroke="#A61E4D"
                    strokeWidth="1.2"
                  />
                  <line
                    x1="4"
                    y1="4"
                    x2="14"
                    y2="4"
                    stroke={canVentHere ? "#FFFFFF" : "#A61E4D"}
                    strokeWidth="1.2"
                  />
                  <line
                    x1="4"
                    y1="8"
                    x2="14"
                    y2="8"
                    stroke={canVentHere ? "#FFFFFF" : "#A61E4D"}
                    strokeWidth="1.2"
                  />
                </g>
              ) : null}

              {/* Interactive walk / shortcut tap prompt */}
              {canWalkHere ? (
                <g transform={`translate(${cx - 24} ${rm.y + rm.h - 19})`}>
                  <rect width="48" height="14" rx="7" fill="#0A7B4C" />
                  <text
                    x="24"
                    y="10"
                    textAnchor="middle"
                    fontSize="8"
                    fontWeight="800"
                    fill="#FFFFFF"
                  >
                    WALK →
                  </text>
                </g>
              ) : canVentHere ? (
                <g transform={`translate(${cx - 28} ${rm.y + rm.h - 19})`}>
                  <rect width="56" height="14" rx="7" fill="#A61E4D" />
                  <text
                    x="28"
                    y="10"
                    textAnchor="middle"
                    fontSize="8"
                    fontWeight="800"
                    fill="#FFFFFF"
                  >
                    SHORTCUT
                  </text>
                </g>
              ) : null}

              {/* Visual Task proof burst */}
              {hasVisualBurst ? (
                <g transform={`translate(${cx - 34} ${cy - 28})`}>
                  <rect width="68" height="16" rx="8" fill="#0A7B4C" />
                  <text
                    x="34"
                    y="11"
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="800"
                    fill="#FFFFFF"
                  >
                    ★ CLEAR!
                  </text>
                </g>
              ) : null}

              {/* Fog of War soft veil over non-visible rooms */}
              {!isVisible ? (
                <rect
                  x={rm.x}
                  y={rm.y}
                  width={rm.w}
                  height={rm.h}
                  rx="11"
                  fill={blackout && !isMole ? "#101418" : "#CBD1C8"}
                  opacity={blackout && !isMole ? 0.58 : 0.24}
                  pointerEvents="none"
                />
              ) : null}

              {/* Knocked-out bodies inside visible rooms */}
              {view.visibleBodies
                .filter((b) => b.room === rm.id)
                .map((b, bi) => {
                  const bx = cx + 46 - bi * 32;
                  const by = cy + 8;
                  return (
                    <g key={`body-${b.seat}`} transform={`translate(${bx} ${by})`}>
                      <circle r="13" fill="#FDECEA" stroke="#B92B27" strokeWidth="2.2" />
                      <path
                        d="M-5 -5l10 10M5 -5l-10 10"
                        stroke="#B92B27"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                      />
                      <rect x="-24" y="12" width="48" height="12" rx="6" fill="#B92B27" />
                      <text
                        x="0"
                        y="20.5"
                        textAnchor="middle"
                        fontSize="7.5"
                        fontWeight="800"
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

        {/* Animated smooth-walking character tokens inside visible rooms */}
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
            const isMe = occ.seat === you;
            const isFellow = view.fellowMoles.includes(occ.seat);
            const label = seatName(seats, occ.seat).slice(0, 9);

            return (
              <g
                key={`occ-${occ.seat}`}
                style={{
                  transform: `translate(${tx}px, ${ty}px)`,
                  transition: "transform 680ms cubic-bezier(0.2, 0.8, 0.2, 1)",
                }}
                pointerEvents="none"
              >
                {/* Ground shadow */}
                <ellipse cx="0" cy="12" rx="11" ry="4" fill="#101418" opacity="0.16" />
                {/* Selection / Mole halo */}
                {isMe || isFellow || occ.shielded ? (
                  <circle
                    cx="0"
                    cy="0"
                    r="15"
                    fill="none"
                    stroke={occ.shielded ? "#14777C" : isFellow ? "#A61E4D" : "#0A7B4C"}
                    strokeWidth="2.2"
                    strokeDasharray={occ.shielded ? "3 2" : undefined}
                  />
                ) : null}
                {/* Expressive character medallion */}
                <circle
                  cx="0"
                  cy="0"
                  r="12"
                  fill={av?.color ?? "#A61E4D"}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  opacity={occ.alive ? 1 : 0.45}
                />
                {/* Face dot */}
                <circle cx="0" cy="-2" r="5" fill="#8C5332" opacity={occ.alive ? 1 : 0.55} />
                <circle cx="-1.8" cy="-2.2" r="0.9" fill="#101418" />
                <circle cx="1.8" cy="-2.2" r="0.9" fill="#101418" />
                {/* Name plate */}
                <rect
                  x="-24"
                  y="13"
                  width="48"
                  height="12"
                  rx="6"
                  fill="#101418"
                  fillOpacity="0.82"
                />
                <text
                  x="0"
                  y="21.5"
                  textAnchor="middle"
                  fontSize="7.5"
                  fontWeight="800"
                  fill={isFellow ? "#FDA4AF" : "#FFFFFF"}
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
