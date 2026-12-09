import Link from "next/link";
import GlossaryDiagram from "@/components/GlossaryDiagram";
import StudySearch from "@/components/StudySearch";
import { conceptFor } from "@/lib/concepts";
import { studyDiagramFor, type DiagramKey } from "@/lib/diagrams";
import { glossaryEntryCount, glossarySections } from "@/lib/playbookGlossary";
import { searchItems, termAnchor, termHref } from "@/lib/playbookLinks";
import { playIdFor } from "@/lib/plays";
import { drillHref } from "@/lib/decisions";

// Study hall: search, then every term by letter. Each entry has its own id (term-<concept id>)
// so the games and the search can link straight to it.
export default function StudyHall() {
  return (
    <>
      <div>
        <div className="label text-btc-orange">Study hall</div>
        <h1 className="display text-4xl md:text-6xl mt-3">All {glossaryEntryCount} terms.</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-btc-white/80">
          Effort matters more when it has direction. A missed read is not just a mistake. It is information. Learn the word, see the pattern, rep it again.
        </p>
      </div>

      {/* Tap targets are 44px (UI audit finding 7). The letters are 44px boxes. A term name and its
          "Watch it" button keep their size and reach past their edges instead, so the page is no longer. */}
      <section id="glossary" className="mt-12 scroll-mt-28 grid min-w-0 lg:grid-cols-[12.5rem_1fr] gap-8 items-start">
        <aside className="min-w-0 lg:sticky lg:top-28">
          <div className="label text-btc-orange mb-4">Glossary index</div>
          <nav aria-label="Playbook glossary letters" className="flex w-full max-w-full min-w-0 lg:grid lg:grid-cols-4 gap-2 overflow-x-auto pb-2">
            {glossarySections.map((section) => (
              <a
                key={section.letter}
                href={`#letter-${section.letter.toLowerCase()}`}
                className="mono inline-flex min-h-[2.75rem] min-w-[2.75rem] shrink-0 items-center justify-center border border-white/15 px-3 text-sm text-btc-white/80 hover:border-btc-orange hover:text-btc-orange transition"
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
              <div className="mt-5 grid md:grid-cols-2 gap-px overflow-hidden border border-white/10 bg-btc-black">
                {section.entries.map((entry) => {
                  const concept = conceptFor(entry.term);
                  const play = (concept?.diagram as DiagramKey | undefined) ?? studyDiagramFor(entry.term);
                  const full = concept?.play ?? playIdFor(entry.term);
                  // other names the entry title does not already show
                  const also = (concept?.aliases ?? []).filter((a) => !entry.term.toLowerCase().includes(a.toLowerCase()));
                  return (
                    <div
                      key={entry.term}
                      id={concept ? termAnchor(concept.id) : undefined}
                      className="scroll-mt-28 bg-btc-black p-5 transition-colors duration-700 target:bg-btc-orange/15"
                    >
                      <h3 className="mono text-base text-btc-white">
                        {concept ? (
                          <Link href={termHref(concept.id)} className="relative inline-block underline decoration-white/25 underline-offset-4 transition before:absolute before:-inset-x-2 before:-inset-y-3 before:content-[''] hover:text-btc-orange hover:decoration-btc-orange">
                            {entry.term}
                          </Link>
                        ) : (
                          entry.term
                        )}
                      </h3>
                      {also.length ? <div className="mt-1 text-sm text-btc-white/60">Also called {also.join(", ")}</div> : null}
                      <div className="mt-3 text-base leading-relaxed text-btc-white/78">
                        {entry.definition}
                        {full ? <GlossaryDiagram playId={full} /> : play ? <GlossaryDiagram name={play} /> : null}
                      </div>
                      {full ? (
                        <Link href={drillHref(full)} className="mono mt-3 inline-block min-h-[44px] border border-white/25 px-3 py-2.5 text-sm text-btc-white transition hover:border-btc-orange focus-visible:outline focus-visible:outline-btc-orange">
                          Practice the reads as a player <span aria-hidden="true">→</span>
                        </Link>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </section>
    </>
  );
}
