import type { ReactNode } from "react";

// The screen at the end of a session. One layout for an IQ Game level, Today's Training and the
// Lab, so finishing feels the same everywhere: what it was, how it went, the numbers, what to do
// next.
//
// Real numbers only (Coach T's rule). Everything shown here is counted from what the athlete just
// did or read from their saved record. Nothing is estimated, rated or rounded up. A game passes in
// what is true for it: a level has stars and can unlock the next one, a training session and a
// lab do not, so they never show stars or say anything was unlocked.

// A boxed section: "What you worked on", "Run these again".
export function DonePanel({ title, right, children }: { title: string; right?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mx-auto mt-6 max-w-md border border-white/10 bg-btc-black px-4 py-4 text-left" data-panel={title}>
      <div className="flex items-baseline justify-between gap-4">
        <span className="label text-btc-orange">{title}</span>
        {right ? <span className="mono text-sm">{right}</span> : null}
      </div>
      {children}
    </div>
  );
}

// Rows of "how many right out of how many", each with a bar. A row nothing was asked in says none.
export function DoneBars({ rows }: { rows: { name: string; got: number; of: number }[] }) {
  return (
    <div className="mt-3 grid gap-3">
      {rows.map((r) => (
        <div key={r.name} className="grid grid-cols-[7.5rem_1fr_auto] items-center gap-3">
          <span className="text-sm text-btc-white/85">{r.name}</span>
          <span className="h-2 bg-white/10" aria-hidden="true">
            <span className={`block h-full origin-left transition-transform duration-700 ease-out ${r.of && r.got / r.of >= 0.7 ? "bg-emerald-400" : "bg-btc-orange"}`} style={{ transform: `scaleX(${r.of ? r.got / r.of : 0})` }} />
          </span>
          <span className="mono text-sm text-btc-white/80">{r.of ? `${r.got}/${r.of}` : "none"}</span>
        </div>
      ))}
    </div>
  );
}

type Props = {
  label: ReactNode; // the small line on top: which game or level
  title: string; // the headline
  top?: ReactNode; // under the headline: stars, on a level
  note?: ReactNode; // one plain sentence
  tiles: { k: string; v: ReactNode }[]; // the three numbers
  actions: ReactNode; // the buttons
  children?: ReactNode; // panels between the note and the numbers
};

export default function SessionDone({ label, title, top, note, tiles, actions, children }: Props) {
  return (
    <div className="quiz-in relative" data-testid="session-done">
      <div className="label text-btc-orange">{label}</div>
      <h2 className="display mt-4 text-5xl md:text-7xl">{title}</h2>
      {top ? <div className="mt-6">{top}</div> : null}
      {note ? <p className="mx-auto mt-6 max-w-md text-btc-white/80">{note}</p> : null}
      {children}
      <dl className="mx-auto mt-6 grid max-w-md gap-px border border-white/10 bg-white/10" style={{ gridTemplateColumns: `repeat(${tiles.length}, minmax(0, 1fr))` }}>
        {tiles.map((s) => (
          <div key={s.k} className="bg-btc-black px-2 py-4">
            <dd className="mono text-2xl text-btc-orange">{s.v}</dd>
            <dt className="label mt-1">{s.k}</dt>
          </div>
        ))}
      </dl>
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">{actions}</div>
    </div>
  );
}
