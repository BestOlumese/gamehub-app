"use client";

import {
  allowedBuiltInSignals,
  PAIR_COLOURS,
  PAIR_NAMES,
  signalInfo,
  type JackpotBuiltInSignalId,
  type JackpotRules,
  type JackpotSignalId,
  type JackpotView,
} from "@gamehub/engine/jackpot";
import type { SeatPublic } from "@gamehub/protocol";
import { Button } from "@gamehub/ui/forms/button";
import { Check, Lock, Sparkles } from "lucide-react";
import { useState } from "react";
import { seatName } from "../rps/names";

type Props = {
  view: JackpotView;
  rules: JackpotRules;
  seats: SeatPublic[];
  secondsLeft: number;
  onSetHuddle: (
    realSign: JackpotSignalId,
    fakeSign?: JackpotBuiltInSignalId | null,
    customWord?: string | null,
  ) => void;
  onLock: () => void;
};

/**
 * Private Partner Huddle: shown before Round 1 (12 s) and on sign-swap huddles (8 s).
 * Strictly shows ONLY the viewer's own pair's sign state — rivals and spectators see a waiting card.
 */
export function HuddleSheet({ view, rules, seats, secondsLeft, onSetHuddle, onLock }: Props) {
  const myTeam = view.myTeam;
  const mySign = view.myTeamSign;
  const inHuddle = myTeam !== null && view.huddleTeams.includes(myTeam) && !!mySign;

  const builtIns = allowedBuiltInSignals(rules.signalPool);
  const tells = builtIns.filter((s) => s.category === "tell");
  const banter = builtIns.filter((s) => s.category === "banter");
  const fidgets = builtIns.filter((s) => s.category === "fidget");

  const [customDraft, setCustomDraft] = useState(mySign?.customWord ?? "");
  const [pickingFake, setPickingFake] = useState(false);

  if (!inHuddle || !mySign || myTeam === null || view.you === null) {
    return (
      <div className="mx-auto w-full max-w-md rounded-[22px] border border-line bg-surface p-6 text-center shadow-md">
        <div className="mx-auto mb-3 grid size-12 place-items-center rounded-full bg-(--g-soft) text-(--g)">
          <Lock size={22} aria-hidden="true" />
        </div>
        <h2 className="font-display text-xl font-extrabold text-ink">Private partner huddle</h2>
        <p className="mt-1.5 text-sm text-ink-2">
          {view.you === null
            ? "Pairs are agreeing on their secret signals right now."
            : "A caught pair is picking a fresh secret signal. Your sign stays locked in."}
        </p>
        <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-line bg-paper px-3.5 py-1.5 text-xs font-bold text-ink tabular-nums">
          Starting in {Math.max(0, secondsLeft)} s
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {view.huddleTeams.map((t) => {
            const locked = !!view.huddleLockedTeams[t];
            return (
              <span
                key={t}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${locked ? "border-brand/40 bg-brand-soft text-brand-strong" : "border-line bg-paper text-ink-2"}`}
              >
                {locked ? <Check size={12} aria-hidden="true" /> : null}
                {PAIR_NAMES[t] ?? `Pair ${t + 1}`}
              </span>
            );
          })}
        </div>
      </div>
    );
  }

  const pairColor = PAIR_COLOURS[myTeam] ?? "#9E4B18";
  const partnerSeat = view.myPartner;
  const partnerLabel = partnerSeat !== null ? seatName(seats, partnerSeat) : "Partner";
  const iLocked = mySign.lockedSeats.includes(view.you);
  const partnerLocked = partnerSeat !== null && mySign.lockedSeats.includes(partnerSeat);
  const currentInfo = signalInfo(mySign.realSign);
  const fakeInfo = mySign.fakeSign ? signalInfo(mySign.fakeSign) : null;

  function applyCustom() {
    const clean = customDraft.trim().slice(0, 24);
    if (clean.length < 2) return;
    onSetHuddle("custom", mySign?.fakeSign ?? null, clean);
  }

  return (
    <div className="mx-auto w-full max-w-lg overflow-hidden rounded-[22px] border border-line bg-surface shadow-lg">
      {/* Header strip */}
      <div className="flex items-center justify-between gap-3 border-b border-line bg-(--g-soft) px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-bold text-(--g)">
            <Lock size={13} aria-hidden="true" /> Private partner huddle
          </p>
          <h2 className="mt-0.5 font-display text-lg leading-snug font-extrabold text-ink sm:text-xl">
            Pick your secret sign with {partnerLabel}
          </h2>
        </div>
        <span
          className="shrink-0 rounded-full border px-3 py-1 font-display text-sm font-extrabold tabular-nums"
          style={{
            color: pairColor,
            borderColor: `${pairColor}40`,
            backgroundColor: "#FFFFFF",
          }}
        >
          {Math.max(0, secondsLeft)} s
        </span>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {/* Live team agreement summary */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-line bg-paper px-3.5 py-2.5 text-xs">
          <div className="min-w-0">
            <span className="font-semibold text-ink-2">Active sign: </span>
            <span className="font-bold text-ink">
              {mySign.realSign === "custom" && mySign.customWord
                ? `"${mySign.customWord}"`
                : currentInfo.label}
            </span>
            {fakeInfo ? (
              <span className="ml-2 text-ink-2">
                · Bait: <strong className="text-ink">{fakeInfo.short}</strong>
              </span>
            ) : null}
          </div>
          <span className="flex items-center gap-1 font-bold text-brand-strong">
            {partnerLocked ? (
              <>
                <Check size={13} aria-hidden="true" /> {partnerLabel} ready
              </>
            ) : (
              <span className="text-ink-2">Waiting on {partnerLabel}</span>
            )}
          </span>
        </div>

        {/* Real vs Bait toggle when fakeSignSlot is enabled */}
        {rules.fakeSignSlot ? (
          <div className="flex gap-1.5 rounded-control bg-surface-2 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setPickingFake(false)}
              className={`flex-1 rounded-[9px] px-3 py-1.5 transition-colors ${!pickingFake ? "bg-surface text-ink shadow-sm" : "text-ink-2 hover:text-ink"}`}
            >
              Real sign (Jackpot)
            </button>
            <button
              type="button"
              onClick={() => setPickingFake(true)}
              className={`flex-1 rounded-[9px] px-3 py-1.5 transition-colors ${pickingFake ? "bg-surface text-ink shadow-sm" : "text-ink-2 hover:text-ink"}`}
            >
              Bait sign {fakeInfo ? `(${fakeInfo.short})` : "(Optional)"}
            </button>
          </div>
        ) : null}

        {/* Signal pickers */}
        <div className="max-h-[36dvh] space-y-3.5 overflow-y-auto pr-0.5">
          {tells.length > 0 ? (
            <div>
              <p className="mb-1.5 text-[11px] font-bold tracking-wide text-ink-2 uppercase">
                Avatar tells
              </p>
              <div className="flex flex-wrap gap-1.5">
                {tells.map((sig) => {
                  const selected = pickingFake
                    ? mySign.fakeSign === sig.id
                    : mySign.realSign === sig.id;
                  const disabled = pickingFake && mySign.realSign === sig.id;
                  return (
                    <button
                      key={sig.id}
                      type="button"
                      disabled={disabled}
                      onClick={() =>
                        pickingFake
                          ? onSetHuddle(
                              mySign.realSign,
                              selected ? null : sig.id,
                              mySign.customWord,
                            )
                          : onSetHuddle(
                              sig.id,
                              mySign.fakeSign === sig.id ? null : mySign.fakeSign,
                              null,
                            )
                      }
                      className={`rounded-full border px-3 py-1.5 text-xs font-bold transition-colors disabled:opacity-35 ${selected ? "border-brand bg-brand text-white" : "border-line bg-surface text-ink hover:border-line-edge hover:bg-surface-2"}`}
                    >
                      {sig.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {banter.length > 0 ? (
            <div>
              <p className="mb-1.5 text-[11px] font-bold tracking-wide text-ink-2 uppercase">
                Naija banter
              </p>
              <div className="flex flex-wrap gap-1.5">
                {banter.map((sig) => {
                  const selected = pickingFake
                    ? mySign.fakeSign === sig.id
                    : mySign.realSign === sig.id;
                  const disabled = pickingFake && mySign.realSign === sig.id;
                  return (
                    <button
                      key={sig.id}
                      type="button"
                      disabled={disabled}
                      onClick={() =>
                        pickingFake
                          ? onSetHuddle(
                              mySign.realSign,
                              selected ? null : sig.id,
                              mySign.customWord,
                            )
                          : onSetHuddle(
                              sig.id,
                              mySign.fakeSign === sig.id ? null : mySign.fakeSign,
                              null,
                            )
                      }
                      className={`rounded-full border px-3 py-1.5 text-xs font-bold transition-colors disabled:opacity-35 ${selected ? "border-brand bg-brand text-white" : "border-line bg-surface text-ink hover:border-line-edge hover:bg-surface-2"}`}
                    >
                      {sig.short}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {fidgets.length > 0 ? (
            <div>
              <p className="mb-1.5 text-[11px] font-bold tracking-wide text-ink-2 uppercase">
                Card fidgets
              </p>
              <div className="flex flex-wrap gap-1.5">
                {fidgets.map((sig) => {
                  const selected = pickingFake
                    ? mySign.fakeSign === sig.id
                    : mySign.realSign === sig.id;
                  const disabled = pickingFake && mySign.realSign === sig.id;
                  return (
                    <button
                      key={sig.id}
                      type="button"
                      disabled={disabled}
                      onClick={() =>
                        pickingFake
                          ? onSetHuddle(
                              mySign.realSign,
                              selected ? null : sig.id,
                              mySign.customWord,
                            )
                          : onSetHuddle(
                              sig.id,
                              mySign.fakeSign === sig.id ? null : mySign.fakeSign,
                              null,
                            )
                      }
                      className={`rounded-full border px-3 py-1.5 text-xs font-bold transition-colors disabled:opacity-35 ${selected ? "border-brand bg-brand text-white" : "border-line bg-surface text-ink hover:border-line-edge hover:bg-surface-2"}`}
                    >
                      {sig.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Custom code word (real sign only) */}
          {!pickingFake && rules.customWord ? (
            <div>
              <p className="mb-1.5 flex items-center gap-1 text-[11px] font-bold tracking-wide text-ink-2 uppercase">
                <Sparkles size={12} aria-hidden="true" /> Custom code word
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customDraft}
                  maxLength={24}
                  placeholder="e.g. Lagos traffic"
                  onChange={(e) => setCustomDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      applyCustom();
                    }
                  }}
                  className="h-10 min-w-0 flex-1 rounded-control border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-3 focus:border-brand focus:outline-none"
                />
                <Button
                  variant="secondary"
                  size="md"
                  disabled={customDraft.trim().length < 2}
                  onClick={applyCustom}
                >
                  Use word
                </Button>
              </div>
            </div>
          ) : null}
        </div>

        <Button block onClick={onLock} disabled={iLocked}>
          {iLocked ? "Locked in — waiting for others…" : "Lock in sign"}
        </Button>
      </div>
    </div>
  );
}
