import Link from "next/link";
import LegacyHashRedirect from "@/components/LegacyHashRedirect";
import FirstRun from "@/components/FirstRun";
import MakesToday from "@/components/MakesToday";
import TrainToday from "@/components/TrainToday";
import { coverages } from "@/lib/pnrLab";
import { glossaryEntryCount } from "@/lib/playbookGlossary";
import { plays } from "@/lib/plays";
import { allTerms, levels } from "@/lib/quiz";

const shareTitle = "How well do you know the game? - BTC Ballers IQ Game";
const shareText = "Play from Rookie to Hall of Fame, then step into the Film Room and make the read.";

export const metadata = {
  title: "Today's training - BTC Ballers IQ",
  alternates: { canonical: "https://btcballers.training/playbook" },
  description:
    "Four ways to learn the game: the Basketball IQ Game, 5 on 5 plays on the Chalkboard, the Pick and Roll Lab, and Study hall.",
  openGraph: {
    title: shareTitle,
    description: shareText,
    url: "https://btcballers.training/playbook",
    siteName: "BTC Ballers IQ",
    images: [{ url: "/og-quiz.png", width: 1200, height: 630, alt: "The BTC Ballers Basketball IQ Game" }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: shareTitle,
    description: shareText,
    images: ["/og-quiz.png"],
  },
};

// Each part of the Playbook has its own page now. This page is the way in.
const parts = [
  {
    href: "/iq",
    label: "The IQ Game",
    title: "Learn the language.",
    about: "True or false, multiple choice, matching and animated plays. Earn stars to unlock the next level.",
    count: `${levels.length} levels, ${allTerms.length} terms`,
    go: "Play the IQ Game",
  },
  {
    href: "/chalkboard",
    label: "5 on 5",
    title: "Read the play.",
    about: "Watch a play run one step at a time with the defense on the floor. Then it freezes and you pick who is open.",
    count: `${plays.length} plays`,
    go: "Play the 5 on 5 Game",
  },
  {
    href: "/lab",
    label: "Pick and Roll Lab",
    title: "You have the ball.",
    about: "Read the coverage, tap the court to make your play, and see what happens. Every choice gets a grade and a reason.",
    count: `${coverages.length} coverages`,
    go: "Run the pick and roll",
  },
  {
    href: "/study",
    label: "Study hall",
    title: "Look it up.",
    about: "Every term with the other names coaches use and a diagram to watch. Search by name or by meaning.",
    count: `${glossaryEntryCount} terms`,
    go: "Study the terms",
  },
  {
    href: "/progress",
    label: "My progress",
    title: "Know what to work on.",
    about: "What you have learned, what you are forgetting and what to train today. Saved on this device only.",
    count: "No account",
    go: "See my progress",
  },
];

export default function PlaybookPage() {
  return (
    <div className="max-w-6xl mx-auto px-5 pb-20 pt-10 md:pt-16">
      <LegacyHashRedirect />
      <section>
        <div className="flex items-center gap-3">
          <span className="h-2 w-2 rounded-full bg-btc-orange status-pulse" aria-hidden="true" />
          <span className="label text-btc-orange">The Playbook</span>
        </div>
        <h1 className="display text-5xl md:text-7xl mt-3">
          How well do you <span className="text-btc-orange">know the game?</span>
        </h1>
      </section>

      {/* the one obvious thing to do comes first. The parts of the Playbook follow. */}
      <div className="mt-6 md:mt-8">
        <FirstRun>
          <TrainToday />
          <MakesToday />
        </FirstRun>
      </div>

      <p className="mt-10 max-w-2xl text-lg md:text-xl text-btc-white/85 leading-relaxed">
        Players forget set plays. They keep actions. Learn the words, watch the actions, read the defense, then make the decision yourself.
      </p>
      <h2 className="label mt-8 text-btc-orange">Or pick a part</h2>

      <ul className="mt-3 grid gap-4 md:grid-cols-2">
        {parts.map((p) => (
          <li key={p.href}>
            <Link
              href={p.href}
              className="group flex h-full flex-col border border-white/10 bg-btc-dim p-6 transition hover:-translate-y-0.5 hover:border-btc-orange md:p-8"
            >
              <span className="flex items-center justify-between gap-4">
                <span className="label text-btc-orange">{p.label}</span>
                <span className="mono text-xs text-btc-white/60">{p.count}</span>
              </span>
              <span className="display mt-4 block text-4xl md:text-5xl">{p.title}</span>
              <span className="mt-3 block text-base leading-relaxed text-btc-white/80">{p.about}</span>
              <span
                className="mt-6 inline-block self-start border border-white/30 px-5 py-3 font-semibold transition group-hover:border-btc-orange group-hover:text-btc-orange"
              >
                {p.go} <span aria-hidden="true">→</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
