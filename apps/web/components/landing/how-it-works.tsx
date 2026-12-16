import { Dices, Share2, SquarePlus } from "lucide-react";
import { SectionHeading } from "./section-heading";

const steps = [
  {
    icon: SquarePlus,
    title: "Make a room",
    body: "Pick a game and your house rules. You get a 6-letter room code straight away.",
  },
  {
    icon: Share2,
    title: "Drop the link",
    body: "Send it to your WhatsApp group. Friends sit at the table in two taps.",
  },
  {
    icon: Dices,
    title: "Play now",
    body: "Short a player? Easy, Medium or Hard bots take empty seats so you never wait.",
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-heading"
      className="scroll-mt-20 border-y border-line bg-surface"
    >
      <div className="mx-auto max-w-content px-4 py-16 sm:px-8 sm:py-24">
        <SectionHeading
          id="how-heading"
          eyebrow="How it works"
          title="From group chat to game in a minute"
          lead="No app store, no waiting around for a missing seat."
        />
        <ol className="mt-10 grid gap-5 sm:grid-cols-3">
          {steps.map((s, i) => (
            <li
              key={s.title}
              className="flex flex-col rounded-card border border-line bg-paper p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="flex size-11 items-center justify-center rounded-control bg-surface text-brand shadow-sm ring-1 ring-line">
                  <s.icon size={20} aria-hidden="true" />
                </span>
                <span className="font-display text-xs font-extrabold tracking-widest text-ink-3 tabular-nums">
                  0{i + 1}
                </span>
              </div>
              <h3 className="mt-6 font-display text-lg font-extrabold text-ink">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
