import { Bot, SlidersHorizontal, Smartphone, WifiOff } from "lucide-react";
import { SectionHeading } from "./section-heading";

const points = [
  {
    icon: WifiOff,
    title: "Network drop? Your seat waits.",
    body: "If your connection goes, we hold your seat for 60 seconds. After that a bot plays for you until you're back.",
  },
  {
    icon: Bot,
    title: "No empty chairs",
    body: "Bots on Easy, Medium or Hard fill any seat nobody takes, so the game never stalls.",
  },
  {
    icon: SlidersHorizontal,
    title: "Your house rules",
    body: "Pick 2 stacking, Whot decking, Naija draft, City Booms. Set it once for your room.",
  },
  {
    icon: Smartphone,
    title: "Light on data and phone",
    body: "Nothing to install. Built to run smoothly on budget Android phones over 4G.",
  },
];

export function WhyItWorks() {
  return (
    <section
      aria-labelledby="why-heading"
      className="mx-auto max-w-content px-4 py-16 sm:px-8 sm:py-24"
    >
      <SectionHeading
        id="why-heading"
        eyebrow="Built to hold up"
        title="Built for real phones and real networks"
        lead="Designed for budget Android browsers over 4G — fast first load, zero clutter."
      />
      <ul className="mt-10 grid gap-5 sm:grid-cols-2">
        {points.map((p) => (
          <li key={p.title} className="tile p-6">
            <span className="flex size-10 items-center justify-center rounded-control bg-brand-soft text-brand-strong">
              <p.icon size={20} aria-hidden="true" />
            </span>
            <h3 className="mt-5 font-display text-lg font-extrabold text-ink">{p.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{p.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
