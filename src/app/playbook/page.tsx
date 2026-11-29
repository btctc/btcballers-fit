import Link from "next/link";
import GlossaryDiagram from "@/components/GlossaryDiagram";
import PlayBoard from "@/components/PlayBoard";
import PlaybookDock from "@/components/PlaybookDock";
import PnrLab from "@/components/PnrLab";
import StudySearch from "@/components/StudySearch";
import PlaybookQuiz from "@/components/PlaybookQuiz";
import { conceptFor } from "@/lib/concepts";
import type { SearchItem } from "@/lib/studySearch";
import { studyDiagramFor, type DiagramKey } from "@/lib/diagrams";
import { glossaryEntryCount, glossarySections } from "@/lib/playbookGlossary";
import { playIdFor, plays } from "@/lib/plays";
import { allTerms, levels } from "@/lib/quiz";

const shareTitle = "How well do you know the game? - BTC Ballers IQ Game";
const shareText = "Play from Rookie to Hall of Fame, then step into the Film Room and make the read.";

export const metadata = {
  title: "Basketball IQ Game - BTC Ballers",
  description:
    "Learn the language of basketball with the BTC Ballers IQ Game. True or false, multiple choice, matching, and animated plays, from Rookie to Hall of Fame.",
  openGraph: {
    title: shareTitle,
    description: shareText,
    url: "https://btcballers.fit/playbook",
    siteName: "BTC Ballers",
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

// The concept registry ties the three parts of this page together. These two maps are worked
// out here on the server, so the games get plain links and the registry stays out of the
// code a phone has to download.
const anchor = (id: string) => `term-${id}`;
const actionConcept = (action: string) => conceptFor(action) ?? conceptFor(action.replace(/ (screen|cut)$/i, ""));
// IQ Game term -> its Study hall entry
const gameStudyLinks: Record<string, string> = Object.fromEntries(
  allTerms.flatMap((t) => {
    const c = conceptFor(t.term);
    return c?.studyTerm ? [[t.term, anchor(c.id)]] : [];
  }),
);
// 5 on 5 action -> its Study hall entry
const actionStudyLinks: Record<string, string> = Object.fromEntries(
  [...new Set(plays.flatMap((p) => p.actions))].flatMap((a) => {
    const c = actionConcept(a);
    return c?.studyTerm ? [[a, anchor(c.id)]] : [];
  }),
);

// What the Study hall search looks through: every entry, under every name it goes by.
const searchItems: SearchItem[] = glossarySections.flatMap((s) =>
  s.entries.flatMap((e) => {
    const c = conceptFor(e.term);
    return c ? [{ id: c.id, term: e.term, names: [c.name, ...c.aliases], definition: e.definition }] : [];
  }),
);

export default function PlaybookPage() {
  return (
    <div className="max-w-6xl mx-auto px-5 py-20">
      <PlaybookDock />
      <section>
        <div className="flex items-center gap-3">
          <span className="h-2 w-2 rounded-full bg-btc-orange status-pulse" aria-hidden="true" />
          <span className="label text-btc-orange">The Basketball IQ Game</span>
        </div>
        <h1 className="display text-6xl md:text-8xl mt-3">
          How well do you <span className="text-btc-orange">know the game?</span>
        </h1>
        <p className="mt-8 max-w-2xl text-lg md:text-xl text-btc-white/85 leading-relaxed">
          Play your way from Rookie to Hall of Fame, then step into the Film Room, where the play freezes and you make the read. {levels.length} levels and {allTerms.length} terms to master. Every run brings new words.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="#quiz" className="bg-btc-orange text-btc-black px-5 py-3 font-semibold hover:bg-btc-white transition">
            Play now
          </a>
          <a href="#plays" className="border border-white/30 px-5 py-3 font-semibold hover:border-btc-orange hover:text-btc-orange transition">
            Learn 5 on 5 plays
          </a>
          <a href="#lab" className="border border-white/30 px-5 py-3 font-semibold hover:border-btc-orange hover:text-btc-orange transition">
            Run the pick and roll
          </a>
          <a href="#glossary" className="border border-white/30 px-5 py-3 font-semibold hover:border-btc-orange hover:text-btc-orange transition">
            Study the terms
          </a>
        </div>
      </section>

      <section id="quiz" className="mt-14 scroll-mt-28 max-md:scroll-mt-[3.75rem]">
        <PlaybookQuiz studyLinks={gameStudyLinks} />
      </section>

      <section id="plays" className="mt-14 scroll-mt-28">
        <PlayBoard studyLinks={actionStudyLinks} />
      </section>

      <section id="lab" className="mt-14 scroll-mt-28">
        <PnrLab />
      </section>

      <div className="mt-24 border-t border-white/10 pt-16">
        <div className="label text-btc-orange">Study hall</div>
        <h2 className="display text-4xl md:text-6xl mt-3">All {glossaryEntryCount} terms.</h2>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-btc-white/80">
          Effort matters more when it has direction. A missed read is not just a mistake. It is information. Learn the word, see the pattern, rep it again.
        </p>
      </div>

      <section id="glossary" className="mt-12 scroll-mt-28 grid min-w-0 lg:grid-cols-[12rem_1fr] gap-8 items-start">
        <aside className="min-w-0 lg:sticky lg:top-28">
          <div className="label text-btc-orange mb-4">Glossary index</div>
          <nav aria-label="Playbook glossary letters" className="flex w-full max-w-full min-w-0 lg:grid lg:grid-cols-4 gap-2 overflow-x-auto pb-2">
            {glossarySections.map((section) => (
              <a
                key={section.letter}
                href={`#letter-${section.letter.toLowerCase()}`}
                className="mono shrink-0 border border-white/15 px-3 py-2 text-sm text-btc-white/80 hover:border-btc-orange hover:text-btc-orange transition"
              >
                {section.letter}
              </a>
            ))}
          </nav>
          <Link
            href="/programs"
            className="mt-6 hidden lg:inline-block border border-btc-orange px-4 py-3 text-sm font-semibold text-btc-orange hover:bg-btc-orange hover:text-btc-black transition"
          >
            Train These Reads
          </Link>
        </aside>

        <div className="min-w-0 space-y-12">
          <StudySearch items={searchItems} />
          {glossarySections.map((section) => (
            <section key={section.letter} id={`letter-${section.letter.toLowerCase()}`} className="scroll-mt-28">
              <div className="flex items-baseline gap-4 border-b border-white/10 pb-4">
                <h2 className="display text-5xl text-btc-orange">{section.letter}</h2>
                <div className="label">{section.entries.length} terms</div>
              </div>
              <dl className="mt-5 grid md:grid-cols-2 gap-px overflow-hidden border border-white/10 bg-btc-black">
                {section.entries.map((entry) => {
                  const concept = conceptFor(entry.term);
                  const play = (concept?.diagram as DiagramKey | undefined) ?? studyDiagramFor(entry.term);
                  const full = concept?.play ?? playIdFor(entry.term);
                  // other names the entry title does not already show
                  const also = (concept?.aliases ?? []).filter((a) => !entry.term.toLowerCase().includes(a.toLowerCase()));
                  return (
                    <div
                      key={entry.term}
                      id={concept ? anchor(concept.id) : undefined}
                      className="scroll-mt-28 bg-btc-black p-5 transition-colors duration-700 target:bg-btc-orange/15"
                    >
                      <dt className="mono text-base text-btc-white">{entry.term}</dt>
                      {also.length ? <div className="mt-1 text-sm text-btc-white/60">Also called {also.join(", ")}</div> : null}
                      <dd className="mt-3 text-base leading-relaxed text-btc-white/78">
                        {entry.definition}
                        {full ? <GlossaryDiagram playId={full} /> : play ? <GlossaryDiagram name={play} /> : null}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </section>
          ))}
        </div>
      </section>
    </div>
  );
}
