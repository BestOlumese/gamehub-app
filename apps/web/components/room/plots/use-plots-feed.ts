"use client";

import {
  boomInfo,
  CARDS,
  naira,
  SPACES,
  type BoomId,
  type Deck,
  type PlotsState,
} from "@gamehub/engine/plots";
import type { SeatPublic } from "@gamehub/protocol";
import { useEffect, useRef, useState } from "react";
import { useRoom, type RoomEvent } from "@/lib/room/store";
import { seatName } from "../rps/names";
import { sfx } from "../sounds";
import type { BoardPopup, BoardRipple, BoardTransfer } from "./board";
import { PlotsPlayback } from "./playback";
import { colourOfToken, tokensFor } from "./tokens";

const nameOf = (space: unknown) => SPACES[Number(space)]?.name ?? "";

/** Plays events back at human pace (3D dice, arc hops, flights, popups, sounds). */
export function usePlotsFeed(seats: SeatPublic[], me: number | null) {
  const [pos, setPos] = useState<number[] | null>(null);
  const [dice, setDice] = useState<{ seat: number; dice: [number, number]; key: number } | null>(
    null,
  );
  const [rolling, setRolling] = useState(false);
  const [line, setLine] = useState<{ text: string; n: number } | null>(null);
  const [card, setCard] = useState<{ deck: Deck; text: string; seat: number; key: number } | null>(
    null,
  );
  const [playing, setPlaying] = useState(false);
  const [mover, setMover] = useState<number | null>(null);
  const [hopKey, setHopKey] = useState(0);
  const [flying, setFlying] = useState<{ seat: number; kind: "express" | "police" } | null>(null);
  const [claimedSpace, setClaimedSpace] = useState<number | null>(null);
  const [builtSpace, setBuiltSpace] = useState<number | null>(null);
  const [sirenKey, setSirenKey] = useState(0);
  const [bumpKey, setBumpKey] = useState(0);
  const [releasedSeat, setReleasedSeat] = useState<number | null>(null);
  const [ripples, setRipples] = useState<BoardRipple[]>([]);
  const [transfers, setTransfers] = useState<BoardTransfer[]>([]);
  const [popups, setPopups] = useState<BoardPopup[]>([]);
  const [cashFlash, setCashFlash] = useState<Record<number, "gain" | "loss">>({});
  const seatsRef = useRef(seats);
  useEffect(() => {
    seatsRef.current = seats;
  }, [seats]);

  useEffect(() => {
    const who = (seat: unknown) =>
      Number(seat) === me ? "You" : seatName(seatsRef.current, Number(seat));
    const whom = (seat: unknown) =>
      Number(seat) === me ? "you" : seatName(seatsRef.current, Number(seat));
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const later = (ms: number, fn: () => void) => {
      const t = setTimeout(() => {
        timers.delete(t);
        fn();
      }, ms);
      timers.add(t);
    };
    const sound = (play: () => void) => useRoom.getState().soundOn && play();
    let lineTimer: ReturnType<typeof setTimeout> | undefined;
    let seq = 0;
    const say = (text: string) => {
      const n = Date.now();
      setLine({ text, n });
      clearTimeout(lineTimer);
      lineTimer = setTimeout(() => setLine((l) => (l?.n === n ? null : l)), 3200);
    };
    const pop = (space: number, text: string, tone: BoardPopup["tone"]) => {
      if (!Number.isFinite(space) || space < 0 || space >= SPACES.length) return;
      const id = ++seq;
      setPopups((prev) => [...prev.slice(-5), { id, space, text, tone }]);
      later(reduce ? 520 : 1200, () => setPopups((prev) => prev.filter((p) => p.id !== id)));
    };
    const addRipple = (space: number, seat: number) => {
      if (reduce || !Number.isFinite(space) || space < 0 || space >= SPACES.length) return;
      const id = ++seq;
      const token = tokensFor(seatsRef.current)[seat] ?? seat;
      const colour = colourOfToken(token);
      setRipples((prev) => [...prev.slice(-4), { id, space, colour }]);
      later(480, () => setRipples((prev) => prev.filter((r) => r.id !== id)));
    };
    const sendCoins = (fromSpace: number, toSpace: number, tone: BoardTransfer["tone"]) => {
      if (reduce) return;
      const id = ++seq;
      setTransfers((prev) => [...prev.slice(-3), { id, fromSpace, toSpace, tone }]);
      later(950, () => setTransfers((prev) => prev.filter((t) => t.id !== id)));
    };
    const flashSeat = (seat: number, tone: "gain" | "loss") => {
      if (!Number.isFinite(seat)) return;
      setCashFlash((prev) => ({ ...prev, [seat]: tone }));
      later(750, () =>
        setCashFlash((prev) => {
          if (prev[seat] !== tone) return prev;
          return Object.fromEntries(
            Object.entries(prev).filter(([k]) => Number(k) !== seat),
          ) as Record<number, "gain" | "loss">;
        }),
      );
    };
    const claim = (space: number) => {
      setClaimedSpace(space);
      later(620, () => setClaimedSpace((cur) => (cur === space ? null : cur)));
    };
    const seatSquare = (seat: number) => {
      const view = useRoom.getState().snap?.view as PlotsState | undefined;
      return view?.pos[seat] ?? 0;
    };
    let seen = useRoom.getState().events.at(-1)?.n ?? 0;

    const happen = (e: RoomEvent) => {
      const seat = e.seat;
      switch (e.type) {
        case "rolled": {
          sound(sfx.dice);
          const [a, b] = e.dice as [number, number];
          if (a === b && !e.extra)
            later(reduce ? 0 : 650, () => say(`${who(seat)} rolled doubles`));
          return;
        }
        case "salary": {
          const amount = Number(e.amount);
          const recipient = Number(seat);
          const dest = seatSquare(recipient);
          sound(sfx.cash);
          pop(0, `+${naira(amount)}`, "gain");
          sendCoins(dest === 0 ? -1 : 0, dest, "gain");
          flashSeat(recipient, "gain");
          return say(
            `Payday! ${who(seat)} ${recipient === me ? "collect" : "collects"} ${naira(amount)}`,
          );
        }
        case "rent": {
          const amount = Number(e.amount);
          const space = Number(e.space);
          const landlord = Number(e.to);
          sound(amount >= 200 ? sfx.penalty : sfx.cash);
          pop(space, `-${naira(amount)}`, "loss");
          sendCoins(space, seatSquare(landlord), "gold");
          flashSeat(Number(e.from), "loss");
          flashSeat(landlord, "gain");
          if (amount >= 200) setBumpKey((k) => k + 1);
          return say(
            Number(e.from) === me
              ? `You paid ${naira(amount)} rent to ${whom(e.to)}`
              : `${who(e.from)} paid ${whom(e.to)} ${naira(amount)} rent`,
          );
        }
        case "card": {
          const deck = e.deck as Deck;
          const text = CARDS[deck][Number(e.id)]?.text ?? "";
          setCard({ deck, text, seat: Number(seat), key: ++seq });
          sound(sfx.cardFlip);
          return;
        }
        case "police":
          sound(sfx.siren);
          setSirenKey((k) => k + 1);
          later(reduce ? 0 : 200, () => pop(10, "Busted!", "siren"));
          return say(`${who(seat)} ${Number(seat) === me ? "go" : "goes"} to the Police Post`);
        case "released": {
          const s = Number(seat);
          sound(sfx.special);
          setReleasedSeat(s);
          later(380, () => setReleasedSeat((cur) => (cur === s ? null : cur)));
          pop(10, "Free!", "gain");
          return say(`${who(seat)} ${s === me ? "are" : "is"} out of the Police Post`);
        }
        case "bought": {
          const space = Number(e.space);
          const amount = Number(e.amount);
          sound(sfx.castle);
          claim(space);
          if (amount > 0) pop(space, `-${naira(amount)}`, "info");
          flashSeat(Number(seat), "loss");
          return say(`${who(seat)} bought ${nameOf(space)}`);
        }
        case "auction_started":
          sound(sfx.gavel);
          return say(`Auction: ${nameOf(e.space)}`);
        case "bid":
          sound(sfx.gavel);
          return;
        case "auction_won": {
          const space = Number(e.space);
          const amount = Number(e.amount);
          sound(sfx.gavel);
          claim(space);
          pop(space, `Sold ${naira(amount)}`, "gold");
          flashSeat(Number(seat), "loss");
          return say(`${who(seat)} won ${nameOf(space)} for ${naira(amount)}`);
        }
        case "auction_unsold":
          return say(`Nobody bid. ${nameOf(e.space)} stays with the bank`);
        case "built": {
          const space = Number(e.space);
          const level = Number(e.level);
          sound(sfx.build);
          setBuiltSpace(space);
          later(520, () => setBuiltSpace((cur) => (cur === space ? null : cur)));
          pop(space, level === 5 ? "Hotel!" : "+1 house", "gain");
          flashSeat(Number(seat), "loss");
          return say(
            `${who(seat)} built ${level === 5 ? "a hotel" : "a house"} on ${nameOf(space)}`,
          );
        }
        case "sold": {
          const space = Number(e.space);
          sound(sfx.play);
          flashSeat(Number(seat), "gain");
          return say(`${who(seat)} sold a building on ${nameOf(space)}`);
        }
        case "boom": {
          const b = boomInfo(e.id as BoomId);
          sound(sfx.special);
          return say(`${b.title}! ${b.detail}`);
        }
        case "boom_ended":
          return say("Market news ended");
        case "ajo_paid": {
          const amount = Number(e.amount);
          const recipient = Number(seat);
          const dest = seatSquare(recipient);
          sound(sfx.cash);
          pop(dest, `Ajo +${naira(amount)}`, "gold");
          sendCoins(-1, dest, "gold");
          flashSeat(recipient, "gain");
          return say(`Ajo payout! ${who(seat)} collected ${naira(amount)}`);
        }
        case "free_pass": {
          const space = Number(e.space);
          sound(sfx.special);
          pop(space, "Free pass!", "gain");
          return say(`${who(seat)} used a free pass on ${nameOf(space)}`);
        }
        case "express": {
          const fare = Number(e.fare ?? 0);
          const to = Number(e.to);
          const s = Number(seat);
          sound(sfx.swoosh);
          if (fare > 0) pop(Number(e.from), `-${naira(fare)}`, "info");
          later(reduce ? 0 : 420, () => addRipple(to, s));
          flashSeat(s, "loss");
          return say(`${who(seat)} took express to ${nameOf(to)}`);
        }
        case "buyout_started":
          sound(sfx.gavel);
          return say(`${who(seat)} challenged ${nameOf(e.space)} at ${naira(Number(e.amount))}`);
        case "buyout_won": {
          const space = Number(e.space);
          const amount = Number(e.amount);
          sound(sfx.gavel);
          claim(space);
          pop(space, `Buyout ${naira(amount)}`, "gold");
          flashSeat(Number(seat), "loss");
          if (e.from !== undefined) flashSeat(Number(e.from), "gain");
          return say(`${who(seat)} bought out ${nameOf(space)} for ${naira(amount)}`);
        }
        case "buyout_kept": {
          const space = Number(e.space);
          sound(sfx.gavel);
          claim(space);
          pop(space, "Defended!", "info");
          return say(`${who(seat)} kept ${nameOf(space)}`);
        }
        case "mortgaged":
          flashSeat(Number(seat), "gain");
          return say(`${who(seat)} mortgaged ${nameOf(e.space)}`);
        case "owes":
          sound(sfx.penalty);
          return say(
            Number(e.from) === me
              ? `You owe ${naira(Number(e.amount))}. Sell or mortgage to pay`
              : `${who(e.from)} can't pay ${naira(Number(e.amount))} yet`,
          );
        case "bankrupt": {
          const s = Number(seat);
          sound(sfx.penalty);
          setBumpKey((k) => k + 1);
          pop(seatSquare(s), "Bankrupt!", "loss");
          return say(`${who(seat)} ${s === me ? "are" : "is"} bankrupt`);
        }
        case "jackpot": {
          const amount = Number(e.amount);
          sound(sfx.cash);
          pop(20, `+${naira(amount)}`, "gold");
          sendCoins(-1, 20, "gold");
          flashSeat(Number(seat), "gain");
          return say(
            `Owambe! ${who(seat)} ${Number(seat) === me ? "collect" : "collects"} ${naira(amount)}`,
          );
        }
        case "offer_sent":
          if (Number(e.to) === me) {
            sound(sfx.turn);
            return say(`${who(e.from)} sent you an offer`);
          }
          return;
        case "offer_declined":
          if (Number(e.from) === me) return say(`${who(e.to)} said no to your offer`);
          return;
        case "trade_done":
          sound(sfx.castle);
          return say(`${who(e.from)} and ${whom(e.to)} made a trade`);
        case "last_round":
          sound(sfx.turn);
          return say("Time's up. Last round!");
        case "turn":
          setCard(null);
          if (Number(seat) === me) sound(sfx.turn);
          return;
      }
    };

    const playback = new PlotsPlayback(
      {
        board: (b) => {
          setPos(b);
          setPlaying(b !== null);
          if (b === null) {
            setMover(null);
            setFlying(null);
          }
        },
        dice: (d) => {
          setDice(d);
          if (d) {
            setRolling(true);
            later(reduce ? 0 : 700, () => setRolling(false));
          }
        },
        event: happen,
        hop: (seat, square, last) => {
          sound(sfx.hop);
          if (seat !== undefined) setMover(seat);
          if (last && seat !== undefined && square !== undefined) addRipple(square, seat);
          setHopKey((k) => k + 1);
        },
        fly: (f) => {
          setFlying(f);
          if (f) setMover(f.seat);
        },
        wait: later,
      },
      reduce,
    );

    const unsub = useRoom.subscribe((s, prev) => {
      if (s.events === prev.events) return;
      const fresh = s.events.filter((x) => x.n > seen);
      seen = s.events.at(-1)?.n ?? seen;
      const view = s.snap?.view as PlotsState | undefined;
      if (fresh.length)
        playback.push(
          fresh.map((x) => x.e),
          view?.pos,
        );
    });
    return () => {
      unsub();
      timers.forEach(clearTimeout);
      clearTimeout(lineTimer);
    };
  }, [me]);

  return {
    pos,
    dice,
    rolling,
    line: line?.text ?? null,
    card,
    playing,
    mover,
    hopKey,
    flying,
    claimedSpace,
    builtSpace,
    sirenKey,
    bumpKey,
    releasedSeat,
    ripples,
    transfers,
    popups,
    cashFlash,
  };
}
