"use client";

import {
  bidCost,
  boomInfo,
  EXPRESS_FARE,
  GROUP_COLOUR,
  naira,
  priceOf,
  SPACES,
  type PlotsAction,
  type PlotsRules,
  type PlotsView,
} from "@gamehub/engine/plots";
import type { SeatPublic } from "@gamehub/protocol";
import { Button } from "@gamehub/ui/forms/button";
import { useState, type ReactNode } from "react";
import { seatName } from "../rps/names";
import { mmss } from "../use-now";
import { TimerRing } from "../timer-ring";
import { centreState, type CentreState } from "./centre-state";
import { Die3D } from "./dice-3d";
import { useSeatColour } from "./tokens";

type Act = (a: PlotsAction) => void;

function Swatch({ space }: { space: number }) {
  const sp = SPACES[space];
  return (
    <span
      className="inline-block h-[0.8em] w-[0.8em] shrink-0 rounded-[2px]"
      style={{ background: sp?.kind === "plot" ? GROUP_COLOUR[sp.group] : "#8A8E94" }}
      aria-hidden="true"
    />
  );
}

/** The auction in the board's centre: high bid, countdown ring, quick bids, Pass. */
function AuctionPanel({
  view,
  rules,
  seats,
  me,
  cs,
  ready,
  offset,
  act,
}: {
  view: PlotsView;
  rules: PlotsRules;
  seats: SeatPublic[];
  me: number | null;
  cs: Extract<CentreState, { kind: "auction" }>;
  ready: boolean;
  offset: number;
  act: Act;
}) {
  const [custom, setCustom] = useState("");
  const a = view.auction;
  if (!a) return null;
  const sp = SPACES[a.space];
  const cash = me === null ? 0 : (view.cash[me] ?? 0);
  const bid = (amount: number) => act({ type: "bid", amount });
  const isBuyout = a.seller !== undefined;
  // Small boards (phones) get the essentials: name and price, the ring, quick bids and Pass;
  // a custom amount from 420 px up.
  return (
    <div className="flex w-full flex-col items-center gap-[1.2cqw]">
      <p className="flex items-center gap-1.5 text-[max(12px,2.6cqw)] font-bold">
        <Swatch space={a.space} /> {isBuyout ? "Buyout" : "Auction"}: {sp?.name}
      </p>
      <p className="text-[max(10px,1.8cqw)] text-ink-2">
        {isBuyout && a.seller !== undefined
          ? a.seller === me
            ? `Your plot · you pay only over ${naira(priceOf(a.space))}`
            : `Owned by ${seatName(seats, a.seller)} · list ${naira(priceOf(a.space))}`
          : `Price ${naira(priceOf(a.space))}`}
      </p>
      <div className="relative flex items-center justify-center" style={{ width: 46, height: 46 }}>
        <TimerRing
          key={a.endsAt}
          endsAt={a.endsAt}
          totalMs={rules.auctionSecondsPerBid * 1000}
          offset={offset}
          size={46}
        />
        <span key={a.high} className="plots-pop text-[11px] font-bold tabular-nums">
          {a.by === null ? "–" : naira(a.high)}
        </span>
      </div>
      <p className="text-[max(10px,1.8cqw)] font-semibold">
        {a.by === null
          ? "No bids yet"
          : a.by === me
            ? "You're the highest bidder"
            : `${seatName(seats, a.by)} leads`}
      </p>
      {cs.bidding ? (
        <>
          <div className="grid w-full grid-cols-4 gap-1">
            {[rules.minBidIncrement, 50, 100].map((step, k) => {
              const q = cs.quick.find(
                (x) => x.step === step || (k === 0 && x.step === rules.minBidIncrement),
              );
              const amount = a.by === null ? Math.max(rules.minBidIncrement, step) : a.high + step;
              return (
                <Button
                  key={step}
                  size="md"
                  variant="secondary"
                  className="px-1"
                  disabled={!ready || !q}
                  onClick={() => bid(amount)}
                >
                  {a.by === null ? naira(amount) : `+${naira(step).replace("₦", "")}`}
                </Button>
              );
            })}
            <Button
              size="md"
              variant="ghost"
              className="px-1"
              disabled={!ready}
              onClick={() => act({ type: "pass_bid" })}
            >
              Pass
            </Button>
          </div>
          <form
            className="hidden w-full gap-1 @min-[420px]:flex"
            onSubmit={(e) => {
              e.preventDefault();
              const k = Math.round(Number(custom));
              if (k >= cs.min && me !== null && bidCost(a, me, k) <= cash) {
                bid(k);
                setCustom("");
              }
            }}
          >
            <input
              inputMode="numeric"
              value={custom}
              onChange={(e) => setCustom(e.target.value.replace(/\D/g, ""))}
              placeholder={`Your bid in ₦k, from ${cs.min}`}
              aria-label="Your bid in thousands of naira"
              className="h-10 min-w-0 flex-1 rounded-control border border-line bg-surface px-2 text-sm"
            />
            <Button size="md" variant="secondary" type="submit" disabled={!ready}>
              Bid
            </Button>
          </form>
        </>
      ) : me !== null && a.out.includes(me) ? (
        <p className="text-[max(10px,1.8cqw)] text-ink-2">You passed</p>
      ) : null}
    </div>
  );
}

type Props = {
  view: PlotsView;
  rules: PlotsRules;
  seats: SeatPublic[];
  me: number | null;
  ready: boolean;
  /** Playback is running: hold the buttons until the move is shown. */
  playing: boolean;
  dice: { dice: [number, number]; key: number; seat: number } | null;
  rolling?: boolean;
  card: { deck: string; text: string; seat: number; key: number } | null;
  line: string | null;
  now: number;
  offset: number;
  act: Act;
  onMyPlots: () => void;
};

const small = "text-[max(11px,1.9cqw)]";

/** The middle of the board: clock, dice, what you can do now, the latest news. */
export function Centre({
  view,
  rules,
  seats,
  me,
  ready,
  playing,
  dice,
  rolling = false,
  card,
  line,
  now,
  offset,
  act,
  onMyPlots,
}: Props) {
  const seatColour = useSeatColour();
  const [confirmBankrupt, setConfirmBankrupt] = useState(false);
  const turnSeat = view.order[view.turn] as number;
  const shownDice = dice?.dice ?? view.dice;
  const go = ready && !playing;
  const left = view.endsAt === null ? null : Math.max(0, view.endsAt - now);
  const cs = centreState(view, rules, me);

  let body: ReactNode = null;
  switch (cs.kind) {
    case "auction":
      body = (
        <AuctionPanel
          view={view}
          rules={rules}
          seats={seats}
          me={me}
          cs={cs}
          ready={ready}
          offset={offset}
          act={act}
        />
      );
      break;
    case "owe": {
      const enough = cs.cash + cs.raisable >= cs.amount;
      body = (
        <div className="flex w-full flex-col items-center gap-1.5">
          <p className="text-[max(13px,2.5cqw)] font-bold">
            You owe {naira(cs.amount)}{" "}
            {cs.to === "bank" ? "to the bank" : `to ${seatName(seats, cs.to)}`}
          </p>
          <p className={`${small} text-ink-2`}>
            {enough
              ? `You have ${naira(cs.cash)}. Sell or mortgage to pay (you can raise ${naira(cs.raisable)}).`
              : `You have ${naira(cs.cash)} and can raise only ${naira(cs.raisable)} more.`}
          </p>
          {confirmBankrupt ? (
            <div className="grid w-full grid-cols-2 gap-1.5">
              <Button
                size="md"
                disabled={!ready}
                onClick={() => {
                  setConfirmBankrupt(false);
                  act({ type: "declare_bankruptcy" });
                }}
              >
                Yes, I&apos;m out
              </Button>
              <Button size="md" variant="secondary" onClick={() => setConfirmBankrupt(false)}>
                Keep playing
              </Button>
            </div>
          ) : (
            <>
              {enough ? (
                <Button block disabled={!ready} onClick={() => act({ type: "auto_pay" })}>
                  Raise it for me
                </Button>
              ) : null}
              <div className="grid w-full grid-cols-2 gap-1.5">
                <Button size="md" variant="secondary" disabled={!ready} onClick={onMyPlots}>
                  Choose myself
                </Button>
                <Button
                  size="md"
                  variant="ghost"
                  disabled={!ready}
                  onClick={() => setConfirmBankrupt(true)}
                >
                  Go bankrupt
                </Button>
              </div>
            </>
          )}
        </div>
      );
      break;
    }
    case "raising":
      body = (
        <p className="text-[max(12px,2.2cqw)] font-semibold">
          {seatName(seats, cs.seat)} is raising {naira(cs.amount)}…
        </p>
      );
      break;
    case "roll":
      body = playing ? null : (
        <div className="flex w-full flex-col items-center gap-1.5">
          {cs.detained ? (
            <p className={`${small} font-semibold`}>
              At the Police Post: roll doubles, pay, or use a Bail card
            </p>
          ) : null}
          <Button block disabled={!go} onClick={() => act({ type: "roll" })}>
            {cs.detained ? "Roll for doubles" : cs.again ? "Roll again" : "Roll"}
          </Button>
          {cs.detained ? (
            <div className="grid w-full grid-cols-2 gap-1.5">
              <Button
                size="md"
                variant="secondary"
                disabled={!go || !cs.canPay}
                onClick={() => act({ type: "pay_fine" })}
              >
                Pay {naira(rules.policeFine)}
              </Button>
              <Button
                size="md"
                variant="secondary"
                disabled={!go || !cs.canBail}
                onClick={() => act({ type: "use_bail" })}
              >
                Use Bail card
              </Button>
            </div>
          ) : null}
          {cs.express.length ? (
            <div className="flex w-full flex-wrap justify-center gap-1">
              {cs.express.map((to) => (
                <Button
                  key={to}
                  size="md"
                  variant="secondary"
                  className="h-9 px-2 text-xs"
                  disabled={!go}
                  onClick={() => act({ type: "express_jump", to })}
                >
                  Express → {SPACES[to]?.name} ({naira(EXPRESS_FARE)})
                </Button>
              ))}
            </div>
          ) : null}
        </div>
      );
      break;
    case "buy":
      body = playing ? null : (
        <div className="flex w-full flex-col items-center gap-1.5">
          <p className="flex items-center gap-1.5 text-[max(13px,2.6cqw)] font-bold">
            <Swatch space={cs.space} /> {SPACES[cs.space]?.name}
          </p>
          <div className="grid w-full grid-cols-2 gap-1.5">
            <Button disabled={!go || !cs.canBuy} onClick={() => act({ type: "buy" })}>
              Buy {naira(cs.price)}
            </Button>
            <Button variant="secondary" disabled={!go} onClick={() => act({ type: "decline" })}>
              {rules.auctions ? "Auction" : "Don't buy"}
            </Button>
          </div>
          {!cs.canBuy ? (
            <button
              type="button"
              onClick={onMyPlots}
              className={`${small} font-semibold text-brand-strong underline`}
            >
              Short of cash? Mortgage or sell in My plots
            </button>
          ) : null}
        </div>
      );
      break;
    case "manage":
      body = playing ? null : (
        <div className="flex w-full flex-col items-center gap-1.5">
          {cs.buyout ? (
            <Button
              block
              size="md"
              variant="secondary"
              disabled={!go}
              onClick={() => act({ type: "buyout" })}
            >
              Buyout {SPACES[cs.buyout.space]?.name} ({naira(cs.buyout.floor)})
            </Button>
          ) : null}
          {cs.express.length ? (
            <div className="flex w-full flex-wrap justify-center gap-1">
              {cs.express.map((to) => (
                <Button
                  key={to}
                  size="md"
                  variant="secondary"
                  className="h-9 px-2 text-xs"
                  disabled={!go}
                  onClick={() => act({ type: "express_jump", to })}
                >
                  Express → {SPACES[to]?.name} ({naira(EXPRESS_FARE)})
                </Button>
              ))}
            </div>
          ) : null}
          <Button block disabled={!go} onClick={() => act({ type: "end_turn" })}>
            End turn
          </Button>
        </div>
      );
      break;
    case "turn":
      body = (
        <p className="flex items-center gap-1.5 text-[max(12px,2.2cqw)] font-semibold">
          <span
            className="size-2.5 rounded-full"
            style={{ background: seatColour(cs.seat) }}
            aria-hidden="true"
          />
          {seatName(seats, cs.seat)}&apos;s turn
        </p>
      );
      break;
    default:
      body = null;
  }

  return (
    <>
      <p className="text-[max(10px,1.7cqw)] font-bold tracking-wide text-ink-2 uppercase">
        Naija Plots
        {left !== null ? (
          <span className={`ml-2 tabular-nums ${view.lastRound ? "text-danger-strong" : ""}`}>
            {view.lastRound ? "Last round!" : left > 0 ? `${mmss(left)} left` : "Time's up"}
          </span>
        ) : rules.mode === "timed" ? (
          <span className="ml-2">{rules.timedMinutes} min</span>
        ) : null}
        {rules.ajoPot && (view.ajo ?? 0) > 0 ? (
          <span className="ml-2 text-brand-strong">Ajo {naira(view.ajo ?? 0)}</span>
        ) : null}
      </p>
      {view.boom && !view.auction ? (
        <p
          key={view.boom.id}
          className="plots-pop inline-flex max-w-full items-center gap-1.5 truncate rounded-full border border-accent/60 bg-accent-soft px-2.5 py-0.5 text-[max(10px,1.7cqw)] font-bold text-ink shadow-sm"
        >
          <span className="size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
          <span className="truncate">
            {boomInfo(view.boom.id).title}: {boomInfo(view.boom.id).detail}
          </span>
        </p>
      ) : null}
      {!view.auction ? (
        <div
          className="plots-preserve pointer-events-none flex items-center gap-3.5 rounded-2xl border border-[#d6e0d9] bg-[#edf3ef]/90 px-4 py-2 shadow-[inset_0_2px_5px_rgb(16_24_20/0.06)]"
          aria-live="polite"
          aria-label={shownDice ? `Dice: ${shownDice[0]} and ${shownDice[1]}` : "Dice"}
        >
          {[0, 1].map((k) => (
            <Die3D
              key={k}
              index={k}
              value={shownDice?.[k] ?? null}
              rollKey={dice?.key ?? 0}
              rolling={rolling}
              colour={seatColour(dice?.seat ?? turnSeat)}
            />
          ))}
          {shownDice && shownDice[0] === shownDice[1] && dice?.key ? (
            <span
              key={`dbl-${dice.key}`}
              className="plots-pop rounded-full border border-[#d59d1e] bg-accent px-2 py-0.5 text-[max(9px,1.5cqw)] font-extrabold tracking-wider text-ink uppercase shadow-sm"
            >
              Doubles!
            </span>
          ) : null}
        </div>
      ) : null}
      {card && !view.auction ? (
        <div key={card.key} className="plots-preserve pointer-events-none w-full">
          <div className="plots-card-3d relative w-full">
            {/* Front face: crisp studio Gist / Hustle card */}
            <div
              className={`w-full overflow-hidden rounded-control border border-[#d2ddd5] bg-surface text-left shadow-md ${small} leading-snug`}
              style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}
            >
              <div
                className={`flex items-center justify-between px-2.5 py-1 text-[max(9px,1.5cqw)] font-extrabold tracking-wider uppercase ${card.deck === "gist" ? "bg-accent-soft text-ink" : "bg-brand-soft text-brand-strong"}`}
              >
                <span>{card.deck === "gist" ? "Gist" : "Hustle"}</span>
                <span className="size-1.5 rounded-full bg-current opacity-65" aria-hidden="true" />
              </div>
              <p className="px-2.5 py-1.5 font-medium text-ink">{card.text}</p>
            </div>
            {/* Back face: geometric Ankara card back visible during the 180° flip */}
            <div
              aria-hidden="true"
              className={`bg-ankara absolute inset-0 flex items-center justify-center rounded-control border shadow-md ${card.deck === "gist" ? "border-[#d59d1e] bg-accent" : "border-brand-strong bg-brand"}`}
              style={{
                transform: "rotateY(180deg)",
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                backgroundSize: "18px 18px",
              }}
            >
              <span className="rounded-full bg-surface/95 px-2.5 py-0.5 text-[10px] font-extrabold tracking-widest text-ink uppercase shadow-sm">
                {card.deck === "gist" ? "Gist" : "Hustle"}
              </span>
            </div>
          </div>
        </div>
      ) : null}
      {body ? <div className="plots-centre-ui w-full">{body}</div> : null}
      <p
        className={`h-[1.3em] max-w-full truncate ${small} font-semibold text-ink-2`}
        aria-live="polite"
      >
        {view.auction ? "" : (line ?? "")}
      </p>
    </>
  );
}
