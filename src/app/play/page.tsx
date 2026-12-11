import Link from "next/link";
import { plays } from "@/lib/plays";
import { allTerms, levels } from "@/lib/quiz";
import { filmShelf } from "@/lib/filmRoom";
import { scenes } from "@/lib/threeOnThree";

const title = "Play - BTC Ballers IQ";
const description = "Read the floor in 3 on 3, 5 on 5 and the Film Room, or train your vocabulary in the IQ Game.";
export const metadata = { title, description, alternates: { canonical: "https://btcballers.training/play" } };

const games = [
  { href: "/iq", label: "IQ Game", title: "Learn the language.", about: "Quick questions on the words coaches use. Earn stars to unlock the next level.", count: `${levels.filter((l) => !l.reads).length} levels, ${allTerms.length} terms`, go: "Play the IQ Game" },
  { href: "/chalkboard", label: "5 on 5", title: "Read the play.", about: "A play runs one step at a time with the defense on the floor. It freezes and you pick who is open.", count: `${plays.length} plays`, go: "Play 5 on 5" },
  { href: "/lab/3v3", label: "3 on 3 Lab", title: "Play both sides.", about: "Pick an offensive or defensive role, read the half-court action, and see what your choice opens up.", count: `${scenes.length} possessions`, go: "Play 3 on 3" },
  { href: "/lab/3v3/opponent", label: "3 on 3 vs. CPU", title: "Challenge an opponent.", about: "Play both sides against the computer. Choose a level in practice or play for a local rank.", count: "3 opponent levels", go: "Play vs. CPU" },
  { href: "/film-room", label: "Film Room", title: "Make the read.", about: "Watch the action, pick a player, and make that player's reads on any play in the library.", count: `${filmShelf.length} plays`, go: "Open the Film Room" },
];

export default function Page() {
  return (
    <div className="mx-auto max-w-6xl px-5 pb-20 pt-6 md:pt-8">
      <div className="label text-btc-orange">Play</div>
      <h1 className="display mt-2 text-5xl md:text-7xl">Pick a game.</h1>
      <ul className="mt-6 grid gap-4 md:grid-cols-2">
        {games.map((g) => (
          <li key={g.href}>
            <Link href={g.href} className="group flex h-full flex-col border border-white/10 bg-btc-dim p-5 transition-colors duration-150 hover:border-btc-orange md:p-6">
              <span className="flex items-center justify-between gap-4">
                <span className="label text-btc-orange">{g.label}</span>
                <span className="mono text-xs text-btc-white/60">{g.count}</span>
              </span>
              <span className="display mt-3 block text-3xl md:text-4xl">{g.title}</span>
              <span className="mt-2 block text-base leading-relaxed text-btc-white/80">{g.about}</span>
              <span className="mt-5 inline-flex min-h-[2.75rem] items-center self-start border border-white/30 px-4 font-semibold transition-colors duration-150 group-hover:border-btc-orange group-hover:text-btc-orange">
                {g.go} <span aria-hidden="true" className="ml-1">→</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
