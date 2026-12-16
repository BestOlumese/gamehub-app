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
    <section aria-labelledby="how-heading" className="border-y border-line bg-paper-2/70">
      <div className="mx-auto max-w-content px-4 py-16 sm:px-8 sm:py-20">
        <SectionHeading
          id="how-heading"
          eyebrow="How it works"
          title="From group chat to game in a minute"
        />
        <ol className="mt-10 grid gap-5 sm:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="tile flex flex-col p-6">
              <div className="flex items-center justify-between gap-3">
                <span className="flex size-12 items-center justify-center rounded-control border border-brand/20 bg-brand-soft text-brand-strong">
                  <s.icon size={22} aria-hidden="true" />
                </span>
                <span className="rounded-full bg-surface-2 px-2.5 py-0.5 font-display text-xs font-extrabold text-ink-2 tabular-nums">
                  0{i + 1}
                </span>
              </div>
              <h3 className="mt-5 font-display text-lg font-extrabold">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
