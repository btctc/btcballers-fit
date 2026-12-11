import Link from "next/link";
import { Suspense } from "react";
import { BackToThreeOnThreeReport } from "@/components/ThreeOnThreeReport";
import { notFound } from "next/navigation";
import PlayDiagram from "@/components/PlayDiagram";
import TermProgress from "@/components/TermProgress";
import type { DiagramKey } from "@/lib/diagrams";
import { termAnchor, termHref, termPageFor, termPages } from "@/lib/playbookLinks";

// One page per term, with a link that can be shared. Built ahead of time for every term in
// Study hall. An address that is not a term gets the not-found page.
export const dynamicParams = false;
export const generateStaticParams = () => termPages.map((t) => ({ id: t.id }));

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const t = termPageFor((await params).id);
  if (!t) return {};
  const title = `${t.name}: what it means in basketball - BTC Ballers IQ`;
  return {
    title,
    description: t.definition,
    alternates: { canonical: `https://btcballers.training${termHref(t.id)}` },
    openGraph: { title, description: t.definition, url: `https://btcballers.training${termHref(t.id)}`, siteName: "BTC Ballers IQ", images: [{ url: "/og-iq.png", width: 1200, height: 630, alt: "The BTC Ballers Playbook" }], type: "article" },
    twitter: { card: "summary_large_image", title, description: t.definition, images: ["/og-iq.png"] },
  };
}

export default async function Page({ params }: Props) {
  const t = termPageFor((await params).id);
  if (!t) notFound();
  const chip = "inline-flex min-h-[2.75rem] items-center justify-center border border-white/25 px-3 py-2 text-base font-semibold transition hover:border-btc-orange hover:text-btc-orange";
  return (
    <div className="mx-auto max-w-3xl px-5 pb-20 pt-6 md:pt-8">
      <Suspense fallback={null}><BackToThreeOnThreeReport /></Suspense>
      <div>
      <Link href={`/study#${termAnchor(t.id)}`} className="label relative mb-4 inline-flex items-center gap-2 text-btc-white/75 transition before:absolute before:-inset-x-3 before:-inset-y-4 before:content-[''] hover:text-btc-orange">
        <span aria-hidden="true">←</span> Study hall
      </Link>
      </div>

      <article>
        <div className="label text-btc-orange">{t.side === "defense" ? "Defense" : t.side === "offense" ? "Offense" : "The game"}</div>
        <h1 className="display mt-2 text-5xl md:text-7xl">{t.name}</h1>
        {t.also.length ? <p className="mt-2 text-base text-btc-white/65">Also called {t.also.join(", ")}</p> : null}
        <p className="mt-5 text-xl leading-relaxed text-btc-white md:text-2xl">{t.definition}</p>

        {t.cues.length ? (
          <section className="mt-5 border-l-4 border-btc-orange bg-btc-black p-4">
            <h2 className="label text-btc-orange">Coaching points</h2>
            <ul className="mt-2 space-y-1.5 text-lg leading-relaxed text-btc-white/90">
              {t.cues.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </section>
        ) : null}

        {t.playId || t.diagram ? (
          <div className="mt-6 max-w-md">
            <div className="label mb-2 text-btc-orange">Watch it</div>
            <PlayDiagram name={t.playId ? undefined : (t.diagram as DiagramKey)} playId={t.playId} />
          </div>
        ) : null}

        <div className="mt-8 border border-white/15 bg-btc-black p-4 sm:p-5">
          <TermProgress id={t.id} />
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <Link href="/iq?train=5" className="bg-btc-orange px-4 py-2.5 text-center text-base font-semibold text-btc-black transition hover:bg-btc-white">
              Train today <span aria-hidden="true">→</span>
            </Link>
            <Link href="/iq" className={`text-center ${chip}`}>
              Play the IQ Game
            </Link>
          </div>
        </div>

        {t.related.length ? (
          <section className="mt-8">
            <h2 className="label text-btc-orange">Goes with</h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {t.related.map((r) => (
                <li key={r.id}>
                  <Link href={termHref(r.id)} className={`inline-block ${chip}`}>
                    {r.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {t.plays.length ? (
          <section className="mt-8">
            <h2 className="label text-btc-orange">Where you see it in 5 on 5</h2>
            <p className="mt-2 text-base leading-relaxed text-btc-white/85">{t.plays.join(", ")}.</p>
            <Link href="/chalkboard" className={`mt-3 inline-block ${chip}`}>
              Open the Chalkboard
            </Link>
          </section>
        ) : null}

        {t.sources.length ? (
          <section className="mt-8">
            <h2 className="label text-btc-orange">Checked against</h2>
            <ul className="mt-2 space-y-1 text-sm text-btc-white/70">
              {t.sources.map((s) => (
                <li key={s.title}>
                  {s.url ? (
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-btc-orange">
                      {s.title}
                    </a>
                  ) : (
                    s.title
                  )}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm text-btc-white/55">The wording on this page is Coach T&apos;s.</p>
          </section>
        ) : null}
      </article>

      <nav aria-label="More terms" className="mt-10 flex items-stretch justify-between gap-3 border-t border-white/10 pt-5">
        {t.prev ? (
          <Link href={termHref(t.prev.id)} className={`min-w-0 flex-1 ${chip}`}>
            <span className="label block text-btc-white/60">Before</span>
            <span className="block truncate">{t.prev.name}</span>
          </Link>
        ) : (
          <span className="flex-1" />
        )}
        {t.next ? (
          <Link href={termHref(t.next.id)} className={`min-w-0 flex-1 text-right ${chip}`}>
            <span className="label block text-btc-white/60">Next</span>
            <span className="block truncate">{t.next.name}</span>
          </Link>
        ) : (
          <span className="flex-1" />
        )}
      </nav>
    </div>
  );
}
