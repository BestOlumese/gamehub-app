"use client";

import {
  PAIR_COLOURS,
  PAIR_NAMES,
  partnerOf,
  teamOf,
  type JackpotRules,
} from "@gamehub/engine/jackpot";
import { MOLE_AVATARS } from "@gamehub/engine/mole";
import type { BotLevel, ClientRoomMsg } from "@gamehub/protocol";
import { Avatar } from "@gamehub/ui/data-display/avatar";
import { Alert } from "@gamehub/ui/forms/alert";
import { Button } from "@gamehub/ui/forms/button";
import { Switch } from "@gamehub/ui/forms/switch";
import { ArrowLeftRight, Bot, Crown, Pencil, Shuffle, UserRoundPlus, X } from "lucide-react";
import { useState } from "react";
import dynamic from "next/dynamic";
import type { CreatableGame } from "@/components/create-room/create-room-sheet";
import { describeRules, FIRST_PLAYER, GAME_NAMES, hasFirstPlayer } from "@/lib/game-meta";
import type { Snapshot } from "@/lib/room/store";
import { TOKEN_NAMES, TokenArt, tokensFor } from "./plots/tokens";
import { MoleAvatarArt, moleAvatarsFor } from "./mole/avatar-art";
import { InviteFriendsButton } from "@/components/presence/invite-sheet";
import { SharePanel } from "./share-panel";

const LEVELS: BotLevel[] = ["easy", "medium", "hard"];
// Only the host ever opens it, so it loads on demand (keeps the room page light).
const CreateRoomSheet = dynamic(() =>
  import("@/components/create-room/create-room-sheet").then((m) => m.CreateRoomSheet),
);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

type Props = { snap: Snapshot; send: (m: ClientRoomMsg) => void; notice: string | null };

export function Lobby({ snap, send, notice }: Props) {
  const [editing, setEditing] = useState(false);
  const [swapFrom, setSwapFrom] = useState<number | null>(null);
  const me = snap.you === "spectator" ? null : snap.seats[snap.you];
  // Naija Plots & The Mole: everyone's token/character look (picked, or first free one).
  const plots = snap.room.game === "plots";
  const isMole = snap.room.game === "mole";
  const isJackpot = snap.room.game === "jackpot";
  const jpRules = isJackpot ? (snap.room.rules as JackpotRules) : null;
  const tokens = plots ? tokensFor(snap.seats) : isMole ? moleAvatarsFor(snap.seats) : [];
  const isHost = !!me?.host;
  const host = snap.seats.find((s) => s.host);
  const filled = snap.seats.filter((s) => s.status !== "empty").length;
  const empty = snap.room.size - filled;
  const people = snap.seats.filter((s) => s.userId).length;
  // The website goes live before the game server updates; an older server doesn't send this yet.
  const firstPlayer = snap.room.firstPlayer ?? "random";
  // Empty seats get bots at start (if the host chose that), or are dropped if enough people are in.
  const evenOk = !isJackpot || empty === 0 || !!snap.room.botFill || filled % 2 === 0;
  const canStart = evenOk && (empty === 0 || !!snap.room.botFill || filled >= snap.room.minPlayers);
  const startLabel =
    empty === 0
      ? "Start game"
      : snap.room.botFill
        ? `Start game · bots take ${empty} ${empty === 1 ? "seat" : "seats"}`
        : !evenOk
          ? `Need an even number of players (${filled} seated)`
          : filled >= snap.room.minPlayers
            ? `Start with ${filled} players`
            : "Waiting for players";

  function handleSwapTap(seatIndex: number) {
    if (swapFrom === null) {
      setSwapFrom(seatIndex);
      return;
    }
    if (swapFrom !== seatIndex) {
      send({ t: "swap_seat", a: swapFrom, b: seatIndex });
    }
    setSwapFrom(null);
  }

  return (
    <div className="mx-auto w-full max-w-lg space-y-6 px-4 py-6">
      <SharePanel
        code={snap.room.code ?? ""}
        gameName={GAME_NAMES[snap.room.game]}
        tone={snap.room.game}
      />
      <InviteFriendsButton
        kind="room"
        code={snap.room.code ?? ""}
        game={snap.room.game}
        name={null}
        exclude={snap.seats.flatMap((s) => (s.userId ? [s.userId] : []))}
      />

      <section aria-labelledby="players-h">
        <div className="mb-2 flex items-baseline justify-between px-1">
          <h2 id="players-h" className="eyebrow">
            Players
          </h2>
          <span className="flex items-center gap-3 text-sm text-ink-2 tabular-nums">
            {isHost && filled > 1 ? (
              <button
                type="button"
                onClick={() => send({ t: "shuffle" })}
                className="inline-flex items-center gap-1.5 rounded-control px-2 py-1 font-semibold text-brand-strong hover:bg-brand-soft"
              >
                <Shuffle size={15} aria-hidden="true" /> Shuffle seats
              </button>
            ) : null}
            {filled}/{snap.room.size}
          </span>
        </div>
        {swapFrom !== null ? (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-control border border-brand/35 bg-brand-soft/65 px-3 py-2 text-xs font-semibold text-brand-strong">
            <span>Tap another seat to swap with Seat {swapFrom + 1}.</span>
            <button
              type="button"
              onClick={() => setSwapFrom(null)}
              className="underline hover:no-underline"
            >
              Cancel
            </button>
          </div>
        ) : null}
        <ul className="divide-y divide-line overflow-hidden tile">
          {snap.seats.map((seat) => {
            const pairIdx = isJackpot ? teamOf(seat.index, snap.room.size) : -1;
            const oppIdx = isJackpot ? partnerOf(seat.index, snap.room.size) : -1;
            const pairColor = pairIdx >= 0 ? (PAIR_COLOURS[pairIdx] ?? "#9E4B18") : null;
            const swapSelected = swapFrom === seat.index;
            return (
              <li
                key={seat.index}
                className={`flex flex-col gap-2.5 px-4 py-3.5 ${swapSelected ? "bg-brand-soft/45" : ""}`}
              >
                <div className="flex items-center gap-3">
                  {seat.status === "empty" ? (
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-line text-ink-3">
                      <UserRoundPlus size={18} aria-hidden="true" />
                    </span>
                  ) : seat.userId ? (
                    <span
                      className={`shrink-0 ${seat.status === "away" ? "opacity-40 grayscale" : ""}`}
                    >
                      <Avatar username={seat.name} image={seat.avatar} size={40} />
                    </span>
                  ) : (
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink-2">
                      <Bot size={20} aria-hidden="true" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold">
                      <span className="truncate">
                        {seat.status === "empty"
                          ? "Waiting for a friend…"
                          : seat.userId
                            ? `@${seat.name}`
                            : seat.name}
                      </span>
                      {seat.host ? (
                        <Crown size={15} className="shrink-0 text-accent" aria-label="Host" />
                      ) : null}
                      {isJackpot && pairColor ? (
                        <span
                          className="inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold whitespace-nowrap"
                          style={{
                            color: pairColor,
                            borderColor: `${pairColor}40`,
                            backgroundColor: `${pairColor}14`,
                          }}
                        >
                          <span
                            className="size-1.5 shrink-0 rounded-full"
                            style={{ backgroundColor: pairColor }}
                            aria-hidden="true"
                          />
                          {PAIR_NAMES[pairIdx] ?? `Pair ${pairIdx + 1}`}
                        </span>
                      ) : null}
                      {plots && seat.status !== "empty" ? (
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold whitespace-nowrap text-ink-2">
                          <TokenArt token={tokens[seat.index] ?? 0} size={18} />
                          {TOKEN_NAMES[tokens[seat.index] ?? 0]}
                        </span>
                      ) : null}
                      {isMole && seat.status !== "empty" ? (
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold whitespace-nowrap text-ink-2">
                          <MoleAvatarArt avatarIndex={tokens[seat.index] ?? 0} size={20} />
                          {MOLE_AVATARS[tokens[seat.index] ?? 0]?.name}
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-0.5 text-sm text-ink-2">
                      {seat.status === "connected"
                        ? seat.index === snap.you
                          ? "You"
                          : "Here"
                        : seat.status === "away"
                          ? "Not here right now"
                          : seat.status === "bot"
                            ? "Computer player"
                            : "Open seat"}
                      {isJackpot ? ` · Seat ${seat.index + 1} (with Seat ${oppIdx + 1})` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {isJackpot && !isHost && me && seat.status === "empty" ? (
                      <Button
                        variant="secondary"
                        size="md"
                        className="px-3"
                        onClick={() => send({ t: "swap_seat", a: me.index, b: seat.index })}
                      >
                        Sit here
                      </Button>
                    ) : null}
                    {isJackpot && isHost ? (
                      <Button
                        variant={swapSelected ? "primary" : "ghost"}
                        size="md"
                        className="gap-1.5 px-2.5"
                        aria-label={
                          swapFrom !== null && !swapSelected
                            ? `Swap Seat ${swapFrom + 1} with Seat ${seat.index + 1}`
                            : `Swap Seat ${seat.index + 1}`
                        }
                        onClick={() => handleSwapTap(seat.index)}
                      >
                        <ArrowLeftRight size={15} aria-hidden="true" />
                        <span className="text-xs">
                          {swapSelected ? "Pick…" : swapFrom !== null ? "Here" : "Swap"}
                        </span>
                      </Button>
                    ) : null}
                    {isHost && seat.status === "bot" && !seat.userId ? (
                      <Button
                        variant="ghost"
                        size="md"
                        className="px-2.5"
                        aria-label={`Remove ${seat.name}`}
                        onClick={() => send({ t: "seat_bot", seat: seat.index, level: null })}
                      >
                        {isJackpot ? (
                          <>
                            <span className="hidden sm:inline">Remove</span>
                            <X size={18} className="sm:hidden" aria-hidden="true" />
                          </>
                        ) : (
                          "Remove"
                        )}
                      </Button>
                    ) : null}
                    {isHost && seat.userId && !seat.host ? (
                      <Button
                        variant="ghost"
                        size="md"
                        className="px-2.5"
                        aria-label={`Remove @${seat.name}`}
                        onClick={() => send({ t: "kick", seat: seat.index })}
                      >
                        <X size={18} aria-hidden="true" />
                      </Button>
                    ) : null}
                  </div>
                </div>
                {isHost && seat.status === "empty" ? (
                  <div
                    className="flex items-center gap-2 sm:pl-[52px]"
                    role="group"
                    aria-label="Add a bot"
                  >
                    <span className="hidden shrink-0 text-xs font-semibold text-ink-2 sm:inline">
                      Add bot:
                    </span>
                    {LEVELS.map((l) => (
                      <Button
                        key={l}
                        variant="secondary"
                        size="md"
                        className="flex-1 px-3 sm:flex-none"
                        onClick={() => send({ t: "seat_bot", seat: seat.index, level: l })}
                      >
                        {cap(l)}
                      </Button>
                    ))}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
        {isJackpot ? (
          <p className="mt-2 px-1 text-sm text-ink-2">
            {jpRules?.randomPairs
              ? "Random pairs is on — seats will shuffle into fresh opposite pairs at kickoff."
              : "Partners sit opposite each other. Tap Sit here or Swap to pick your partner before starting."}
          </p>
        ) : null}
        {isMole ? (
          <p className="mt-2 px-1 text-sm text-ink-2">
            Playing with friends? Hop on a WhatsApp call and mute during tasks — or use built-in
            Meeting Chat &amp; Quick Clues.
          </p>
        ) : null}
        {isHost && filled < snap.room.size ? (
          <p className="mt-2 px-1 text-sm text-ink-2">
            Tap Easy, Medium or Hard to put a bot in an empty seat.
          </p>
        ) : null}
      </section>

      {(plots || isMole) && me ? (
        <section aria-labelledby="token-h">
          <h2 id="token-h" className="eyebrow mb-2 px-1">
            {isMole ? "Your look" : "Your token"}
          </h2>
          <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-labelledby="token-h">
            {(isMole ? MOLE_AVATARS.map((a) => a.name) : TOKEN_NAMES).map((name, token) => {
              const holder = snap.seats.find((x) => x.index !== snap.you && x.token === token);
              const mine = tokens[me.index] === token;
              return (
                <button
                  key={name}
                  type="button"
                  role="radio"
                  aria-checked={mine}
                  disabled={!!holder}
                  onClick={() => send({ t: "token", token })}
                  className={`flex flex-col items-center gap-1 rounded-control border px-1.5 py-2 text-xs font-semibold transition-[border-color,background-color,box-shadow] duration-(--dur-press) disabled:opacity-40 ${mine ? "border-brand bg-brand-soft/60 shadow-sm ring-1 ring-brand/25" : "border-line bg-surface hover:border-line-edge"}`}
                >
                  {isMole ? (
                    <MoleAvatarArt avatarIndex={token} size={34} />
                  ) : (
                    <TokenArt token={token} size={34} />
                  )}
                  <span className="max-w-full truncate">{holder ? `@${holder.name}` : name}</span>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      <section
        aria-labelledby="rules-h"
        className={`tone-${snap.room.game} tile flex items-start gap-3 border-l-[3px] border-l-(--g) px-4 py-3.5 text-sm`}
      >
        <div className="min-w-0 flex-1 space-y-1">
          <h2 id="rules-h" className="font-display text-base font-extrabold text-(--g)">
            {GAME_NAMES[snap.room.game]}
          </h2>
          <p className="text-ink-2">{describeRules(snap.room.game, snap.room.rules)}</p>
          {hasFirstPlayer(snap.room.game) ? (
            <p className="text-ink-2">Goes first: {FIRST_PLAYER[firstPlayer].short}</p>
          ) : null}
        </div>
        {isHost ? (
          <Button variant="secondary" size="md" onClick={() => setEditing(true)}>
            <Pencil size={15} aria-hidden="true" /> Edit
          </Button>
        ) : null}
      </section>

      {isHost ? (
        <section className="flex items-center justify-between gap-3 tile px-4 py-3.5 text-sm">
          <div>
            <h2 id="chat-h" className="font-semibold text-ink">
              Chat
            </h2>
            <p id="chat-d" className="text-ink-2">
              Messages and emotes for everyone in this room.
            </p>
          </div>
          <Switch
            checked={snap.room.chat !== false}
            labelledBy="chat-h"
            describedBy="chat-d"
            onChange={(on) =>
              send({
                t: "config",
                game: snap.room.game,
                rules: snap.room.rules,
                players: snap.room.size,
                botLevel: snap.room.botFill,
                firstPlayer,
                seatBotsNow: false,
                chat: on,
              })
            }
          />
        </section>
      ) : snap.room.chat === false ? (
        <p className="text-center text-sm text-ink-2">The host turned chat off for this room.</p>
      ) : null}

      {notice === "NOT_ENOUGH_PLAYERS" ? (
        <Alert>Add a bot or wait for a friend to join first.</Alert>
      ) : null}
      {notice === "TOO_MANY_PLAYERS" ? (
        <Alert>There are more people in the room than that game or seat count allows.</Alert>
      ) : null}

      {/* Mounted only while open, so it always starts from the room's current setup. */}
      {editing ? (
        <CreateRoomSheet
          open
          onClose={() => setEditing(false)}
          edit={{
            initial: {
              game: snap.room.game as CreatableGame,
              rules: snap.room.rules,
              players: snap.room.size,
              botLevel: snap.room.botFill,
              firstPlayer,
            },
            seated: people,
            onSave: (s) => send({ t: "config", ...s }),
          }}
        />
      ) : null}

      <div className="sticky bottom-0 -mx-4 border-t border-line bg-surface/95 px-4 py-4 backdrop-blur-md">
        {isHost ? (
          <Button block onClick={() => send({ t: "start" })} disabled={!canStart}>
            {startLabel}
          </Button>
        ) : (
          <p className="py-3 text-center font-semibold text-ink-2">
            Waiting for {host ? `@${host.name}` : "the host"} to start…
          </p>
        )}
      </div>
    </div>
  );
}
