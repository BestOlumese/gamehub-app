"use client";

import {
  getMoleMap,
  isMoleTeam,
  isResidentTeam,
  moleNaija,
  nextStepToward,
  ROLE_INFO,
  type MoleAction,
  type MoleRole,
  type MoleRules,
  type MoleTask,
  type MoleView,
} from "@gamehub/engine/mole";
import type { ClientRoomMsg } from "@gamehub/protocol";
import { Button } from "@gamehub/ui/forms/button";
import { Dialog } from "@gamehub/ui/overlays/dialog";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Camera,
  Check,
  Clock,
  Compass,
  Eye,
  EyeOff,
  Footprints,
  HelpCircle,
  Lock,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Wrench,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRoom, type Snapshot } from "@/lib/room/store";
import { seatName } from "../rps/names";
import { sfx } from "../sounds";
import { MoleAvatarArt, moleAvatarsFor } from "./avatar-art";
import { FloorplanMap } from "./floorplan-map";
import { MeetingDesk } from "./meeting-desk";
import { ResultSheet } from "./result-sheet";
import { TaskModal } from "./task-modal";

type Props = { snap: Snapshot; send: (m: ClientRoomMsg) => void };

const ROLE_BULLETS: Record<MoleRole, readonly [string, string, string]> = {
  resident: [
    "Tap green rooms to walk and finish your 3-second tasks.",
    "Check Security CCTV or watch teammates clear Visual Tasks.",
    "Report bodies immediately and vote out The Mole in meetings!",
  ],
  mole: [
    "Catch a Resident alone in a room and tap Knock Out!",
    "Escape fast using dashed crimson Shortcuts (vents).",
    "Trigger Blackouts, 30s Crises, or Door Locks to split the group.",
  ],
  watchman: [
    "Finish tasks like a Resident while watching suspicious players.",
    "Once per match, tap Confront on a suspect in your room.",
    "Hit a Mole to eliminate them — miss an innocent and you fall!",
  ],
  amebo: [
    "You see glowing 8-second footprints whenever someone walks past.",
    "Track who ran away from a room before a body is found.",
    "Share exact room footprints in meetings using Quick Clues!",
  ],
  guard: [
    "Once per round, tap Shield on a teammate standing in your room.",
    "If The Mole tries to knock them out, your shield blocks the hit!",
    "Keep your shield secret so The Mole doesn't target you first.",
  ],
  cruise: [
    "You play solo — you do NOT win with Residents or Moles.",
    "Act subtly suspicious so the table votes YOU out in a meeting!",
    "If you get voted out, you win immediately on the spot.",
  ],
};

/** 1-tap visual quick guide so first-time players understand The Mole in 10 seconds. */
function HowToPlayDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="How to Play The Mole"
      description="Quick 4-step studio guide"
    >
      <div className="space-y-4">
        <div className="overflow-hidden rounded-card border border-line bg-paper">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/art/mole/compound-banner.webp"
            width={720}
            height={405}
            alt="Lagos Compound illustration"
            className="h-32 w-full object-cover"
            loading="lazy"
            decoding="async"
          />
        </div>

        <ol className="space-y-2 text-xs">
          <li className="rounded-control border border-line bg-paper p-2.5">
            <p className="font-extrabold text-ink">1. Walk room-to-room</p>
            <p className="text-ink-2">
              Tap any green room (or tap ANY distant room or task) to walk step-by-step across the
              floorplan. You only see people in your current room.
            </p>
          </li>
          <li className="rounded-control border border-line bg-paper p-2.5">
            <p className="font-extrabold text-brand-strong">2. Residents win by Tasks or Votes</p>
            <p className="text-ink-2">
              Follow the golden <strong>TASK!</strong> pins and complete quick 3-second puzzles, or
              report bodies and vote out every Mole.
            </p>
          </li>
          <li className="rounded-control border border-line bg-paper p-2.5">
            <p className="font-extrabold text-(--g)">3. The Mole hunts in secret</p>
            <p className="text-ink-2">
              Knock out isolated Residents, slip through dashed crimson <strong>Shortcuts</strong>,
              and trigger <strong>Blackouts</strong> or <strong>30s Crises</strong> to cause chaos.
            </p>
          </li>
          <li className="rounded-control border border-line bg-paper p-2.5">
            <p className="font-extrabold text-ink">4. Meetings, Quick Clues & Voting</p>
            <p className="text-ink-2">
              During meetings, chat unlocks and everyone shares 2-tap Quick Clues before locking a
              vote. Review the full <strong>Case File Replay</strong> at the end!
            </p>
          </li>
        </ol>

        <Button block size="md" onClick={onClose}>
          Got it — Back to table
        </Button>
      </div>
    </Dialog>
  );
}

/**
 * The Mole — 4–8 player studio social deduction table.
 * Features zero-jitter server-validated timer sync, illustrated Role Dossiers,
 * Live Mission guidance, Smart Auto-Step navigation, 2.5D architectural maps, and Case File.
 */
export default function MoleTable({ snap, send }: Props) {
  const view = snap.view as MoleView;
  const rules: MoleRules = { ...moleNaija, ...(snap.room.rules as Partial<MoleRules>) };
  const map = getMoleMap(view.mapId);

  const offset = useRoom((s) => s.offset);
  const events = useRoom((s) => s.events);
  const soundOn = useRoom((s) => s.soundOn);

  const [now, setNow] = useState(() => Date.now());
  const [roleHidden, setRoleHidden] = useState(false);
  const [activeTask, setActiveTask] = useState<MoleTask | null>(null);
  const [sabotageMenuOpen, setSabotageMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [destinationRoom, setDestinationRoom] = useState<string | null>(null);

  const seqRef = useRef(0);
  const lastSoundNRef = useRef(0);
  const lastSyncTickRef = useRef<{ key: string; at: number }>({ key: "", at: 0 });

  const avatars = useMemo(() => moleAvatarsFor(snap.seats), [snap.seats]);
  const mySeat = typeof snap.you === "number" ? snap.you : null;
  const isSpectator = mySeat === null;
  const isMole = view.myRole !== null && isMoleTeam(view.myRole);
  const isResident = view.myRole !== null && isResidentTeam(view.myRole);
  const isGhost = !isSpectator && !view.myAlive;
  const serverNow = now + offset;

  const sendAction = useCallback(
    (action: MoleAction) => {
      send({
        t: "act",
        id: `ml-${++seqRef.current}-${Date.now().toString(36)}`,
        v: snap.v,
        a: action,
      });
    },
    [send, snap.v],
  );

  // Smooth countdown tick (250 ms)
  useEffect(() => {
    if (view.phase === "ended") return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [view.phase]);

  // Zero-jitter timer sync: if a timed phase (entering game, discuss end, vote end, eject end,
  // simultaneous step, or crisis countdown) passes 0s by >350 ms without the DO alarm firing yet,
  // nudge the server once via server-validated `tick` so the screen NEVER freezes at 0s!
  useEffect(() => {
    if (mySeat === null || view.phase === "ended") return;
    const deadline =
      view.phase === "roam" && view.sabotage?.kind === "crisis" && view.sabotage.endsAt !== null
        ? view.sabotage.endsAt
        : view.phaseEndsAt;
    if (deadline === null) return;
    if (serverNow < deadline + 350) return;

    const key = `${view.phase}-${view.round}-${view.simStep}-${deadline}`;
    const prev = lastSyncTickRef.current;
    if (prev.key === key && now - prev.at < 1_500) return;
    lastSyncTickRef.current = { key, at: now };
    sendAction({ type: "tick" });
  }, [
    mySeat,
    now,
    serverNow,
    sendAction,
    view.phase,
    view.phaseEndsAt,
    view.round,
    view.sabotage,
    view.simStep,
  ]);

  // Web Audio cues for Mole game events
  useEffect(() => {
    if (!soundOn || events.length === 0) return;
    const unseen = events.filter((item) => item.n > lastSoundNRef.current);
    const newest = unseen.at(-1);
    if (!newest) return;
    lastSoundNRef.current = newest.n;
    for (const item of unseen) {
      const ev = item.e as { type?: string };
      switch (ev.type) {
        case "moved":
        case "vented":
          sfx.moleStep();
          break;
        case "task_done":
        case "visual_task":
        case "sabotage_fixed":
          sfx.moleTask();
          break;
        case "knocked_out":
        case "watchman_hit":
        case "watchman_miss":
          sfx.moleKill();
          break;
        case "sabotage_started":
          sfx.moleAlarm();
          break;
        case "meeting_started":
          sfx.moleMeeting();
          break;
        case "eject_revealed":
          sfx.moleEject();
          break;
        case "match_ended":
          sfx.win();
          break;
      }
    }
  }, [events, soundOn]);

  const secondsLeft = view.phaseEndsAt
    ? Math.max(0, Math.ceil((view.phaseEndsAt - serverNow) / 1000))
    : 0;

  const taskPct =
    view.taskProgress.total > 0
      ? Math.round((view.taskProgress.done / view.taskProgress.total) * 100)
      : 0;

  // ── 1. Illustrated Role Dossier Splash (with instant "Got it — Enter Compound" button!) ──
  if (view.phase === "role_reveal") {
    const info = view.myRole ? ROLE_INFO[view.myRole] : null;
    const bullets = view.myRole ? ROLE_BULLETS[view.myRole] : null;
    const myTasksPreview = view.myTasks.slice(0, 3);

    return (
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-3 py-6 sm:px-5">
        <div className="tile w-full overflow-hidden shadow-lg">
          <div
            className="flex items-center justify-between gap-3 px-5 py-4 text-white"
            style={{ backgroundColor: info?.color ?? "#A61E4D" }}
          >
            <div>
              <p className="text-[11px] font-bold tracking-widest text-white/80 uppercase">
                {map.name} · Secret Role Dossier
              </p>
              <h2 className="mt-0.5 font-display text-2xl font-extrabold sm:text-3xl">
                {info ? `You are ${info.name}` : "Spectating live"}
              </h2>
            </div>
            {info ? (
              <span className="shrink-0 rounded-full bg-white/20 px-3 py-1 text-xs font-extrabold uppercase">
                {info.team}
              </span>
            ) : null}
          </div>

          <div className="space-y-4 p-5">
            <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
              {view.myRole ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/art/mole/role-${view.myRole}.webp`}
                  width={144}
                  height={144}
                  alt={info?.name ?? "Role illustration"}
                  className="size-32 shrink-0 rounded-card border-2 border-line-edge object-cover shadow-sm sm:size-36"
                  decoding="async"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src="/art/mole/compound-banner.webp"
                  width={240}
                  height={135}
                  alt="Compound illustration"
                  className="h-28 w-44 shrink-0 rounded-card border border-line object-cover"
                  decoding="async"
                />
              )}

              <div className="min-w-0 flex-1 space-y-2 text-left">
                {bullets ? (
                  <>
                    <p className="text-[11px] font-bold tracking-wider text-ink-2 uppercase">
                      Your Mission
                    </p>
                    <ul className="space-y-1.5 text-xs leading-snug text-ink sm:text-sm">
                      {bullets.map((line) => (
                        <li key={line} className="flex items-start gap-2">
                          <span
                            className="mt-1.5 size-1.5 shrink-0 rounded-full"
                            style={{ backgroundColor: info?.color ?? "#0A7B4C" }}
                          />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="text-sm text-ink-2">
                    Roles and room locations stay hidden during play. Follow the shared task bar and
                    watch meetings unfold live!
                  </p>
                )}

                {view.fellowMoles.length > 0 ? (
                  <div className="rounded-control border border-(--g)/30 bg-(--g-soft) px-3 py-2 text-xs font-extrabold text-(--g)">
                    Partner Mole: {view.fellowMoles.map((s) => seatName(snap.seats, s)).join(", ")}
                  </div>
                ) : myTasksPreview.length > 0 && isResident ? (
                  <p className="rounded-control border border-line bg-paper px-3 py-1.5 text-xs text-ink-2">
                    <strong className="text-ink">First stop:</strong>{" "}
                    {map.rooms.find((r) => r.id === myTasksPreview[0]?.room)?.name ?? "Compound"} (
                    {myTasksPreview[0]?.label})
                  </p>
                ) : null}
              </div>
            </div>

            {/* Instant Enter CTA + crisp countdown status */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-2 tabular-nums">
                <Clock size={14} aria-hidden="true" />
                {secondsLeft > 0 ? `Starts automatically in ${secondsLeft}s` : "Opening compound…"}
              </span>

              {mySeat !== null ? (
                <Button
                  size="md"
                  disabled={view.myReady}
                  onClick={() => sendAction({ type: "ready" })}
                >
                  {view.myReady ? (
                    <>
                      <Check size={15} aria-hidden="true" />
                      Ready ({view.readyCount}/{view.readyTotal})
                    </>
                  ) : (
                    <>
                      Got it — Enter Compound <ArrowRight size={15} aria-hidden="true" />
                    </>
                  )}
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── 2. Meeting & Ejection Desk ──
  if (
    view.phase === "meeting_discuss" ||
    view.phase === "meeting_vote" ||
    view.phase === "eject_reveal"
  ) {
    return (
      <MeetingDesk
        view={view}
        seats={snap.seats}
        avatars={avatars}
        you={snap.you}
        secondsLeft={secondsLeft}
        onClue={(kind, target, room) =>
          sendAction({
            type: "clue",
            kind,
            ...(target !== undefined ? { target } : {}),
            ...(room !== undefined ? { room } : {}),
          })
        }
        onVote={(target) => sendAction({ type: "vote", target })}
        onReady={() => sendAction({ type: "ready" })}
      />
    );
  }

  // ── 3. Roam / Investigation Desk (and Ended backdrop under ResultSheet) ──
  const myRoomDef = view.myRoom ? (map.rooms.find((r) => r.id === view.myRoom) ?? null) : null;
  const moveCdSec = Math.max(0, Math.ceil((view.myMoveReadyAt - serverNow) / 1000));
  const killCdSec = Math.max(0, Math.ceil((view.myKillReadyAt - serverNow) / 1000));
  const sabCdSec = view.sabotageReadyAt
    ? Math.max(0, Math.ceil((view.sabotageReadyAt - serverNow) / 1000))
    : 0;
  const sabotageLeftSec = view.sabotage?.endsAt
    ? Math.max(0, Math.ceil((view.sabotage.endsAt - serverNow) / 1000))
    : null;

  const canMoveNow =
    view.phase === "roam" &&
    !isSpectator &&
    (view.moveMode === "simultaneous" ? !view.myQueued : serverNow >= view.myMoveReadyAt);

  const taskHere =
    isResident && view.myRoom
      ? (view.myTasks.find((t) => !t.done && t.room === view.myRoom) ?? null)
      : null;

  const nextTask = isResident ? (view.myTasks.find((t) => !t.done) ?? null) : null;

  const bodyHere =
    view.myAlive && view.myRoom
      ? (view.visibleBodies.find((b) => !b.reported && b.room === view.myRoom) ?? null)
      : null;

  const canFixSabotage =
    view.myAlive &&
    view.myRoom !== null &&
    view.sabotage !== null &&
    ((view.sabotage.kind === "blackout" && view.myRoom === map.powerRoom) ||
      (view.sabotage.kind === "crisis" &&
        map.crisisRooms.includes(view.myRoom) &&
        !view.sabotage.fixedNodes.includes(view.myRoom)));

  const canRingBell =
    view.myAlive &&
    view.myRoom === map.bellRoom &&
    view.myBellsLeft > 0 &&
    !view.sabotage &&
    view.phase === "roam";

  const canToggleCams =
    view.myAlive &&
    view.myRoom === map.cctvRoom &&
    view.moveMode === "live" &&
    view.sabotage?.kind !== "blackout" &&
    view.phase === "roam";

  const othersInMyRoom = view.visibleOccupants.filter(
    (o) => o.room === view.myRoom && o.alive && o.seat !== mySeat,
  );
  const killTargets = isMole
    ? othersInMyRoom.filter((o) => !view.fellowMoles.includes(o.seat))
    : [];
  const canGuardHere =
    view.myRole === "guard" && view.myAlive && !view.myGuardUsed && othersInMyRoom.length > 0;
  const canConfrontHere =
    view.myRole === "watchman" && view.myAlive && !view.myWatchmanUsed && othersInMyRoom.length > 0;

  const roleInfo = view.myRole ? ROLE_INFO[view.myRole] : null;
  const showSimLock = view.moveMode === "simultaneous" && view.myQueued;
  const lockedRoom = view.sabotage?.kind === "lock" ? view.sabotage.targetRoom : null;

  // Clear destination highlight once we reach it!
  const activeDest = destinationRoom && destinationRoom !== view.myRoom ? destinationRoom : null;

  // Compute the single clearest Guided Objective room & mission line for beginners!
  let guideRoomId: string | null = null;
  let missionTone: "danger" | "brand" | "mole" | "neutral" = "neutral";
  let missionText = "Tap any green room on the map to explore.";

  if (bodyHere) {
    missionTone = "danger";
    missionText = `Body found! Tap Report ${seatName(snap.seats, bodyHere.seat)} below to call a meeting.`;
  } else if (view.sabotage?.kind === "crisis" && view.myAlive && !isMole) {
    const unfixed = map.crisisRooms.find((id) => !view.sabotage?.fixedNodes.includes(id)) ?? null;
    guideRoomId = unfixed;
    missionTone = "danger";
    const rName = unfixed ? (map.rooms.find((r) => r.id === unfixed)?.short ?? unfixed) : "crisis";
    missionText = canFixSabotage
      ? "You're at the crisis node — tap Fix Crisis now!"
      : `Emergency! Head to ${rName} and tap Fix Crisis (${sabotageLeftSec ?? 0}s left).`;
  } else if (view.sabotage?.kind === "blackout" && view.myAlive && !isMole) {
    guideRoomId = map.powerRoom;
    missionTone = "danger";
    const pName = map.rooms.find((r) => r.id === map.powerRoom)?.short ?? "Power";
    missionText = canFixSabotage
      ? "You're at Power — tap Fix Power to restore lights & CCTV!"
      : `Power is out! Walk to ${pName} to restore lights & CCTV.`;
  } else if (taskHere && !showSimLock) {
    guideRoomId = view.myRoom;
    missionTone = "brand";
    missionText = `Task right here! Tap "Do Task: ${taskHere.label}" below (or tap your room).`;
  } else if (isMole) {
    missionTone = "mole";
    if (killTargets.length > 0 && killCdSec === 0) {
      missionText = `Target in your room! Tap Knock Out below, then slip through a dashed Shortcut.`;
    } else if (killCdSec > 0) {
      missionText = `Blend in near fake tasks — Knock Out ready in ${killCdSec}s.`;
    } else {
      missionText = "Hunt a lone Resident, escape through dashed Shortcuts, or trigger Sabotage.";
    }
  } else if (nextTask) {
    guideRoomId = nextTask.room;
    missionTone = "brand";
    const destName = map.rooms.find((r) => r.id === nextTask.room)?.short ?? nextTask.room;
    const stepId = view.myRoom
      ? nextStepToward(map, view.myRoom, nextTask.room, isGhost ? null : lockedRoom)
      : null;
    const stepName = stepId ? (map.rooms.find((r) => r.id === stepId)?.short ?? stepId) : destName;
    missionText = isGhost
      ? `Ghost duty: tap ${destName} to float through walls and finish "${nextTask.label}".`
      : stepId === nextTask.room
        ? `Next task: "${nextTask.label}" — tap ${destName} right next door!`
        : `Next task: "${nextTask.label}" in ${destName} — tap ${stepName} (or tap ${destName} to auto-step).`;
  } else if (isResident) {
    missionText = "All your tasks are done! Check CCTV, follow suspects, and help spot The Mole.";
  }

  function triggerTask(task: MoleTask) {
    if (rules.taskStyle === "instant" || view.moveMode === "simultaneous") {
      sendAction({ type: "complete_task", taskId: task.id });
    } else {
      setActiveTask(task);
    }
  }

  function handleCurrentRoomTap() {
    if (bodyHere) {
      sendAction({ type: "report" });
    } else if (canFixSabotage) {
      sendAction({ type: "fix_sabotage" });
    } else if (taskHere && !showSimLock) {
      triggerTask(taskHere);
    }
  }

  function handleWalkToward(targetRoomId: string) {
    if (!canMoveNow || !view.myRoom || targetRoomId === view.myRoom) return;
    const step = nextStepToward(map, view.myRoom, targetRoomId, isGhost ? null : lockedRoom);
    if (!step) return;
    setDestinationRoom(targetRoomId === step ? null : targetRoomId);
    sendAction({ type: "move", to: step });
  }

  const hasCurrentActionHotspot = !!(bodyHere || canFixSabotage || (taskHere && !showSimLock));

  return (
    <div className="mx-auto w-full max-w-6xl space-y-3 px-3 py-3 sm:px-5 sm:py-4">
      {/* Top Studio HUD: Task Progress Bar + Role Pill + 1-Tap How-to-Play (?) */}
      <section className="tile flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-display font-extrabold text-ink">
              {map.name} · Round {view.round}
            </span>
            <span className="font-bold text-brand-strong tabular-nums">
              Compound tasks: {view.taskProgress.done}/{view.taskProgress.total} ({taskPct}%)
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full rounded-full bg-brand transition-[width] duration-300"
              style={{ width: `${taskPct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {view.moveMode === "simultaneous" && view.phase === "roam" ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-line bg-surface-2 px-2.5 py-1 text-xs font-extrabold text-ink tabular-nums">
              <Clock size={12} aria-hidden="true" />{" "}
              {secondsLeft > 0 ? `Step ${secondsLeft}s` : "Resolving…"}
            </span>
          ) : null}

          {roleInfo ? (
            <button
              type="button"
              onClick={() => setRoleHidden((h) => !h)}
              title="Tap to hide or show your secret role"
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: roleHidden ? "#525A65" : roleInfo.color }}
            >
              {roleHidden ? (
                <>
                  <Eye size={13} aria-hidden="true" /> Role hidden
                </>
              ) : (
                <>
                  <EyeOff size={13} aria-hidden="true" />
                  {roleInfo.name}
                  {isGhost ? " (Ghost)" : ""}
                </>
              )}
            </button>
          ) : (
            <span className="rounded-full border border-line bg-surface-2 px-3 py-1 text-xs font-bold text-ink-2">
              Spectator
            </span>
          )}

          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            aria-label="How to play The Mole"
            className="inline-flex items-center gap-1 rounded-full border border-line bg-paper px-2.5 py-1 text-xs font-bold text-ink hover:border-line-edge"
          >
            <HelpCircle size={13} aria-hidden="true" /> Guide
          </button>
        </div>
      </section>

      {/* Active Sabotage Alarm Strip */}
      {view.sabotage ? (
        <div
          role="alert"
          className={`flex flex-wrap items-center justify-between gap-2 rounded-card border-2 px-3.5 py-2.5 text-xs font-extrabold ${
            view.sabotage.kind === "crisis"
              ? "mole-alarm border-danger bg-danger-soft text-danger"
              : view.sabotage.kind === "blackout"
                ? "border-accent bg-accent-soft text-ink"
                : "border-(--g) bg-(--g-soft) text-(--g)"
          }`}
        >
          <span className="flex items-center gap-2">
            {view.sabotage.kind === "crisis" ? (
              <AlertTriangle size={16} aria-hidden="true" />
            ) : view.sabotage.kind === "blackout" ? (
              <Zap size={16} aria-hidden="true" />
            ) : (
              <Lock size={16} aria-hidden="true" />
            )}
            {view.sabotage.kind === "crisis"
              ? `${map.crisisName}! Fix ${map.crisisRooms
                  .filter((id) => !view.sabotage?.fixedNodes.includes(id))
                  .map((id) => map.rooms.find((r) => r.id === id)?.short ?? id)
                  .join(" & ")}`
              : view.sabotage.kind === "blackout"
                ? `${map.blackoutName}! Vision & CCTV down — fix at ${map.rooms.find((r) => r.id === map.powerRoom)?.name ?? "Power"}`
                : `Door locked in ${map.rooms.find((r) => r.id === view.sabotage?.targetRoom)?.name ?? "a room"}!`}
          </span>
          {sabotageLeftSec !== null ? (
            <span className="rounded-full bg-danger px-2.5 py-0.5 text-white tabular-nums">
              {sabotageLeftSec > 0 ? `${sabotageLeftSec}s left` : "Checking…"}
            </span>
          ) : null}
        </div>
      ) : null}

      {/* Spectator spoiler-free view */}
      {isSpectator ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="tile overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/art/mole/compound-banner.webp"
              width={720}
              height={405}
              alt="Compound live view"
              className="h-44 w-full object-cover"
              decoding="async"
            />
            <div className="space-y-2 p-6 text-center">
              <h2 className="font-display text-xl font-extrabold text-ink">
                Live Investigation in {map.name}
              </h2>
              <p className="mx-auto max-w-md text-sm text-ink-2">
                Roles, tasks, and room locations stay hidden during play to prevent spoilers. Watch
                the task bar climb and tune in live whenever a meeting is called!
              </p>
            </div>
          </div>

          <aside className="tile min-w-0 p-3.5">
            <h3 className="mb-2.5 font-display text-sm font-extrabold text-ink">
              Players ({view.players.filter((p) => p.alive).length} alive)
            </h3>
            <ul className="space-y-1.5">
              {view.players.map((p) => (
                <li
                  key={p.seat}
                  className="flex items-center justify-between gap-2 rounded-control border border-line bg-paper px-2.5 py-1.5 text-xs"
                >
                  <span className="flex min-w-0 items-center gap-2 font-bold text-ink">
                    <MoleAvatarArt
                      avatarIndex={avatars[p.seat] ?? p.seat}
                      size={24}
                      ghost={!p.alive}
                    />
                    <span className="truncate">{seatName(snap.seats, p.seat)}</span>
                  </span>
                  <span className="shrink-0 font-semibold text-ink-2">
                    {p.alive ? "Alive" : p.ejected ? "Ejected" : "Out"}
                  </span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      ) : (
        /* Player 2-column Studio Investigation Desk */
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_315px]">
          {/* Left: Live Mission Guide + Floorplan Map + Sightings + Thumb-Zone Action Dock */}
          <div className="min-w-0 space-y-3">
            {/* Crystal-Clear Guided Mission Strip */}
            <div
              className={`flex items-center gap-2.5 rounded-card border px-3.5 py-2.5 text-xs font-bold shadow-2xs ${
                missionTone === "danger"
                  ? "border-danger/50 bg-danger-soft text-danger"
                  : missionTone === "brand"
                    ? "border-brand/40 bg-brand-soft/80 text-brand-strong"
                    : missionTone === "mole"
                      ? "border-(--g)/40 bg-(--g-soft) text-(--g)"
                      : "border-line bg-surface text-ink"
              }`}
            >
              <Compass size={16} className="shrink-0" aria-hidden="true" />
              <p className="leading-snug">{missionText}</p>
            </div>

            {/* Live Witness / Footprint / Shortcut Alerts */}
            {view.ventAlerts.length > 0 ||
            view.visualAlerts.length > 0 ||
            view.recentMovements.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {view.ventAlerts.map((v, i) => (
                  <span
                    key={`va-${i}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-danger px-3 py-1 text-xs font-extrabold text-white"
                  >
                    <AlertTriangle size={13} aria-hidden="true" />
                    Saw {seatName(snap.seats, v.seat)} pop out of a shortcut!
                  </span>
                ))}
                {view.visualAlerts.map((v, i) => (
                  <span
                    key={`vis-${i}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-brand px-3 py-1 text-xs font-extrabold text-white"
                  >
                    <Sparkles size={13} aria-hidden="true" />
                    Saw {seatName(snap.seats, v.seat)} finish a visual task — 100% safe!
                  </span>
                ))}
                {view.recentMovements.slice(-2).map((f, i) => {
                  const fromShort = map.rooms.find((r) => r.id === f.from)?.short ?? f.from;
                  const toShort = map.rooms.find((r) => r.id === f.to)?.short ?? f.to;
                  return (
                    <span
                      key={`fp-${i}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-accent/50 bg-accent-soft px-3 py-1 text-xs font-bold text-ink"
                    >
                      <Footprints size={13} className="text-(--g)" aria-hidden="true" />
                      {seatName(snap.seats, f.seat)}: {fromShort} → {toShort}
                    </span>
                  );
                })}
              </div>
            ) : null}

            {/* Illustrated 2.5D Interactive Floorplan Diorama */}
            <FloorplanMap
              view={view}
              seats={snap.seats}
              avatars={avatars}
              you={snap.you}
              canMove={canMoveNow}
              guideRoomId={guideRoomId}
              destinationRoomId={activeDest}
              onMove={(roomId) => {
                if (roomId === activeDest) setDestinationRoom(null);
                sendAction({ type: "move", to: roomId });
              }}
              onVent={(roomId) => {
                setDestinationRoom(null);
                sendAction({ type: "vent", to: roomId });
              }}
              onTapDistantRoom={(targetId, firstStep) => {
                setDestinationRoom(targetId);
                sendAction({ type: "move", to: firstStep });
              }}
              {...(hasCurrentActionHotspot ? { onTapCurrentAction: handleCurrentRoomTap } : {})}
            />

            {/* Thumb-Zone Action Dock */}
            <section className="tile space-y-3 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold tracking-wider text-ink-2 uppercase">
                    {isGhost ? "Ghost roaming" : "You are in"}
                  </p>
                  <p className="font-display text-base font-extrabold text-ink">
                    {myRoomDef?.name ?? "Compound"}
                    {view.myOnCams ? (
                      <span className="ml-2 rounded-full bg-danger-soft px-2 py-0.5 text-[11px] font-extrabold text-danger">
                        CCTV LIVE
                      </span>
                    ) : null}
                  </p>
                </div>

                {showSimLock ? (
                  <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-extrabold text-brand-strong">
                    Move locked · {secondsLeft > 0 ? `${secondsLeft}s` : "resolving…"}
                  </span>
                ) : moveCdSec > 0 && view.moveMode === "live" ? (
                  <span className="rounded-full bg-surface-2 px-3 py-1 text-xs font-bold text-ink-2 tabular-nums">
                    Walking… ({moveCdSec}s)
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-ink-2">
                    Tap any room on the map to walk
                  </span>
                )}
              </div>

              {/* Primary Contextual Action Buttons */}
              <div className="flex flex-wrap gap-2">
                {bodyHere ? (
                  <Button
                    variant="danger"
                    size="md"
                    className="mole-alarm"
                    onClick={() => sendAction({ type: "report" })}
                  >
                    <AlertTriangle size={16} aria-hidden="true" />
                    Report {seatName(snap.seats, bodyHere.seat)}!
                  </Button>
                ) : null}

                {canFixSabotage ? (
                  <Button
                    variant="danger"
                    size="md"
                    onClick={() => sendAction({ type: "fix_sabotage" })}
                  >
                    <Wrench size={16} aria-hidden="true" />
                    Fix {view.sabotage?.kind === "blackout" ? "Power" : "Crisis"}!
                  </Button>
                ) : null}

                {taskHere && !showSimLock ? (
                  <Button size="md" onClick={() => triggerTask(taskHere)}>
                    <Sparkles size={15} aria-hidden="true" />
                    Do Task: {taskHere.label}
                  </Button>
                ) : null}

                {canRingBell ? (
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={() => sendAction({ type: "emergency" })}
                  >
                    <Bell size={15} aria-hidden="true" />
                    Emergency Bell ({view.myBellsLeft})
                  </Button>
                ) : null}

                {canToggleCams ? (
                  <Button
                    variant={view.myOnCams ? "danger" : "secondary"}
                    size="md"
                    onClick={() => sendAction({ type: "cam_toggle" })}
                  >
                    <Camera size={15} aria-hidden="true" />
                    {view.myOnCams ? "Close CCTV" : "Watch CCTV"}
                  </Button>
                ) : null}

                {view.moveMode === "simultaneous" && !showSimLock && view.phase === "roam" ? (
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={() => sendAction({ type: "wait" })}
                  >
                    Hold Room
                  </Button>
                ) : null}

                {/* Mole Sabotage Drawer Toggle */}
                {isMole && view.myAlive && view.phase === "roam" ? (
                  <Button
                    variant="secondary"
                    size="md"
                    disabled={!!view.sabotage || sabCdSec > 0 || showSimLock}
                    onClick={() => setSabotageMenuOpen((o) => !o)}
                  >
                    <Zap size={15} aria-hidden="true" />
                    {view.sabotage
                      ? "Sabotage active"
                      : sabCdSec > 0
                        ? `Sabotage (${sabCdSec}s)`
                        : "Sabotage"}
                  </Button>
                ) : null}
              </div>

              {/* Mole Knock Out Target Picker */}
              {isMole && view.myAlive && view.phase === "roam" ? (
                <div className="flex flex-wrap items-center gap-2 rounded-control border border-(--g)/25 bg-(--g-soft)/55 px-3 py-2">
                  <span className="flex items-center gap-1.5 text-xs font-extrabold text-(--g)">
                    <Skull size={14} aria-hidden="true" />
                    {killCdSec > 0
                      ? `Knock Out ready in ${killCdSec}s`
                      : killTargets.length === 0
                        ? "Knock Out ready — catch someone in your room"
                        : "Knock Out:"}
                  </span>
                  {killCdSec === 0 && !showSimLock
                    ? killTargets.map((o) => (
                        <Button
                          key={o.seat}
                          size="md"
                          variant="danger"
                          className="min-h-9 px-3 py-1.5 text-xs"
                          onClick={() => sendAction({ type: "kill", target: o.seat })}
                        >
                          Knock Out {seatName(snap.seats, o.seat)}
                        </Button>
                      ))
                    : null}
                </div>
              ) : null}

              {/* Mole Sabotage Sub-Drawer */}
              {sabotageMenuOpen && isMole && view.myAlive && !view.sabotage && sabCdSec === 0 ? (
                <div className="grid grid-cols-1 gap-2 rounded-control border border-(--g)/30 bg-paper p-2.5 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => {
                      sendAction({ type: "sabotage", kind: "blackout" });
                      setSabotageMenuOpen(false);
                    }}
                    className="rounded-control border border-line bg-surface px-3 py-2 text-left transition-colors hover:border-(--g)"
                  >
                    <p className="text-xs font-extrabold text-ink">{map.blackoutName}</p>
                    <p className="text-[11px] text-ink-2">Dims vision & kills CCTV.</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sendAction({ type: "sabotage", kind: "crisis" });
                      setSabotageMenuOpen(false);
                    }}
                    className="rounded-control border border-line bg-surface px-3 py-2 text-left transition-colors hover:border-danger"
                  >
                    <p className="text-xs font-extrabold text-danger">{map.crisisName} (30s)</p>
                    <p className="text-[11px] text-ink-2">Fix 2 rooms or Moles win.</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sendAction({
                        type: "sabotage",
                        kind: "lock",
                        ...(view.myRoom ? { room: view.myRoom } : {}),
                      });
                      setSabotageMenuOpen(false);
                    }}
                    className="rounded-control border border-line bg-surface px-3 py-2 text-left transition-colors hover:border-(--g)"
                  >
                    <p className="text-xs font-extrabold text-ink">Lock {myRoomDef?.short}</p>
                    <p className="text-[11px] text-ink-2">Seals room doors for 10s.</p>
                  </button>
                </div>
              ) : null}

              {/* Special Role Action Strips: Guard Shield & Watchman Confront */}
              {canGuardHere && !showSimLock ? (
                <div className="flex flex-wrap items-center gap-2 rounded-control border border-line bg-paper px-3 py-2">
                  <span className="flex items-center gap-1.5 text-xs font-extrabold text-ink">
                    <Shield size={14} className="text-brand-strong" aria-hidden="true" />
                    Guard Shield (1/round):
                  </span>
                  {othersInMyRoom.map((o) => (
                    <Button
                      key={o.seat}
                      size="md"
                      variant="secondary"
                      className="min-h-9 px-3 py-1.5 text-xs"
                      onClick={() => sendAction({ type: "protect", target: o.seat })}
                    >
                      Shield {seatName(snap.seats, o.seat)}
                    </Button>
                  ))}
                </div>
              ) : null}

              {canConfrontHere && !showSimLock ? (
                <div className="flex flex-wrap items-center gap-2 rounded-control border border-danger/30 bg-danger-soft/50 px-3 py-2">
                  <span className="flex items-center gap-1.5 text-xs font-extrabold text-danger">
                    <Swords size={14} aria-hidden="true" />
                    Watchman Confront (1/match):
                  </span>
                  {othersInMyRoom.map((o) => (
                    <Button
                      key={o.seat}
                      size="md"
                      variant="danger"
                      className="min-h-9 px-3 py-1.5 text-xs"
                      onClick={() => sendAction({ type: "confront", target: o.seat })}
                    >
                      Confront {seatName(snap.seats, o.seat)}
                    </Button>
                  ))}
                </div>
              ) : null}
            </section>
          </div>

          {/* Right Sidebar: Role Card Mini-Badge + Interactive Tasks Checklist + Occupants + Roster */}
          <aside className="min-w-0 space-y-3">
            {/* Compact Illustrated Role Identity Card (hidden if player tapped Role Hidden!) */}
            {view.myRole && roleInfo && !roleHidden ? (
              <section className="tile flex items-center gap-3 p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/art/mole/role-${view.myRole}.webp`}
                  width={52}
                  height={52}
                  alt={roleInfo.name}
                  className="size-13 shrink-0 rounded-control border border-line object-cover"
                  loading="lazy"
                  decoding="async"
                />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-xs font-extrabold text-ink">
                    <span>{roleInfo.name}</span>
                    <span
                      className="rounded-full px-1.5 py-0.5 text-[10px] font-bold text-white"
                      style={{ backgroundColor: roleInfo.color }}
                    >
                      {roleInfo.team}
                    </span>
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-ink-2">
                    {roleInfo.tagline}
                  </p>
                </div>
              </section>
            ) : null}

            {/* Interactive Tasks Checklist (tap any task to walk toward it or start it!) */}
            <section className="tile p-3.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-extrabold text-ink">
                  {isMole ? "Fake Task List" : "My Tasks"}
                </h3>
                {isMole ? (
                  <span className="rounded-full bg-(--g-soft) px-2 py-0.5 text-[10px] font-extrabold text-(--g)">
                    Tap to walk
                  </span>
                ) : (
                  <span className="text-xs font-bold text-ink-2 tabular-nums">
                    {view.myTasks.filter((t) => t.done).length}/{view.myTasks.length}
                  </span>
                )}
              </div>
              <ul className="space-y-1.5">
                {view.myTasks.map((t) => {
                  const rm = map.rooms.find((r) => r.id === t.room);
                  const isHere = t.room === view.myRoom && !t.done;
                  const clickableTask =
                    !t.done && (isHere ? isResident && !showSimLock : canMoveNow);
                  return (
                    <li key={t.id}>
                      <button
                        type="button"
                        disabled={!clickableTask}
                        onClick={() => {
                          if (isHere && isResident) triggerTask(t);
                          else handleWalkToward(t.room);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-control border px-2.5 py-2 text-left text-xs transition-colors disabled:cursor-default ${
                          t.done
                            ? "border-brand/30 bg-brand-soft/45 text-ink-2"
                            : isHere
                              ? "border-accent bg-accent-soft/80 font-bold text-ink hover:border-brand"
                              : clickableTask
                                ? "border-line bg-paper text-ink hover:border-brand/60"
                                : "border-line bg-paper text-ink"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className={`truncate font-bold ${t.done ? "line-through" : ""}`}>
                            {t.label}
                          </p>
                          <p className="text-[11px] text-ink-2">
                            {rm?.name ?? t.room}
                            {t.kind === "visual" ? " · Visual proof" : ""}
                          </p>
                        </div>
                        {t.done ? (
                          <Check
                            size={14}
                            className="shrink-0 text-brand-strong"
                            aria-hidden="true"
                          />
                        ) : isHere && isResident ? (
                          <span className="shrink-0 rounded-full bg-brand px-2 py-0.5 text-[10px] font-extrabold text-white">
                            Do
                          </span>
                        ) : clickableTask ? (
                          <span className="shrink-0 text-[10px] font-bold text-brand-strong">
                            Go →
                          </span>
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* Visible Occupants */}
            <section className="tile p-3.5">
              <h3 className="mb-2 font-display text-sm font-extrabold text-ink">
                {view.myOnCams ? "CCTV Live Feed" : `In ${myRoomDef?.short ?? "Room"}`}
              </h3>
              <ul className="space-y-1.5">
                {view.visibleOccupants.map((o) => {
                  const rmShort = map.rooms.find((r) => r.id === o.room)?.short ?? o.room;
                  return (
                    <li
                      key={`vis-${o.seat}`}
                      className="flex items-center justify-between gap-2 rounded-control border border-line bg-paper px-2.5 py-1.5 text-xs"
                    >
                      <span className="flex min-w-0 items-center gap-2 font-bold text-ink">
                        <MoleAvatarArt
                          avatarIndex={avatars[o.seat] ?? o.seat}
                          size={24}
                          ghost={!o.alive}
                        />
                        <span className="truncate">
                          {seatName(snap.seats, o.seat)}
                          {o.seat === mySeat ? " (You)" : ""}
                        </span>
                      </span>
                      <span className="shrink-0 text-[11px] font-semibold text-ink-2">
                        {view.myOnCams
                          ? rmShort
                          : o.shielded
                            ? "Shielded"
                            : o.onCams
                              ? "On CCTV"
                              : "Here"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* Compact Compound Roster */}
            <section className="tile p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="font-display text-sm font-extrabold text-ink">Compound Roster</h3>
                <span className="text-[11px] font-bold text-ink-2">
                  {view.players.filter((p) => p.alive).length}/{view.players.length} alive
                </span>
              </div>
              <ul className="grid grid-cols-2 gap-1.5">
                {view.players.map((p) => (
                  <li
                    key={`ros-${p.seat}`}
                    className={`flex items-center gap-1.5 rounded-control border px-2 py-1.5 text-[11px] ${
                      p.alive
                        ? "border-line bg-paper text-ink"
                        : "border-line/60 bg-surface-2/60 text-ink-2 opacity-70"
                    }`}
                  >
                    <MoleAvatarArt
                      avatarIndex={avatars[p.seat] ?? p.seat}
                      size={20}
                      ghost={!p.alive}
                      className="shrink-0"
                    />
                    <span className="min-w-0 flex-1 truncate font-bold">
                      {seatName(snap.seats, p.seat)}
                    </span>
                    {!p.alive ? (
                      <span className="shrink-0 text-[10px] font-bold text-danger">Out</span>
                    ) : view.moveMode === "simultaneous" && p.hasQueued ? (
                      <Check size={11} className="shrink-0 text-brand-strong" aria-hidden="true" />
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          </aside>
        </div>
      )}

      {/* Interactive Micro-Puzzle Modal */}
      {activeTask && view.phase === "roam" ? (
        <TaskModal
          task={activeTask}
          styleMode={rules.taskStyle}
          onComplete={(taskId) => sendAction({ type: "complete_task", taskId })}
          onClose={() => setActiveTask(null)}
        />
      ) : null}

      {/* 1-Tap Visual How-to-Play Guide */}
      <HowToPlayDialog open={helpOpen} onClose={() => setHelpOpen(false)} />

      {/* End-of-Match Result Sheet + Case File */}
      {view.phase === "ended" ? (
        <ResultSheet
          snap={snap}
          view={view}
          avatars={avatars}
          onRematch={() => send({ t: "rematch" })}
        />
      ) : null}
    </div>
  );
}
