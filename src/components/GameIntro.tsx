import type { ReactNode } from "react";

// What every game shows before it starts, so they all open the same way:
// a small label, the game's name, where the athlete stands, then "How it works" in numbered
// steps with one orange button. (UI audit finding 10.)
export function GameTitle({ label, title, stat }: { label: string; title: string; stat?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4" data-testid="game-title">
      <div>
        <div className="label text-btc-orange">{label}</div>
        <h1 className="display mt-2 text-4xl md:text-6xl">{title}</h1>
      </div>
      {stat ? <div className="mono text-sm text-btc-white/70">{stat}</div> : null}
    </div>
  );
}

export function HowTo({ steps, start, onStart, note, className = "" }: { steps: string[]; start?: string; onStart?: () => void; note?: ReactNode; className?: string }) {
  return (
    <div className={`flex flex-col gap-4 border border-btc-orange/50 bg-btc-black p-4 sm:p-5 ${className}`} data-testid="how-to">
      <div>
        <div className="label text-btc-orange">How it works</div>
        <p className="mt-1 text-base leading-relaxed text-btc-white/85">
          {steps.map((s, i) => (
            <span key={s}>
              <span className="mono font-semibold text-btc-orange">{i + 1}</span> {s}{" "}
            </span>
          ))}
        </p>
        {note}
      </div>
      {start && onStart ? (
        <button type="button" onClick={onStart} className="answer-pulse w-full shrink-0 bg-btc-orange px-6 py-3.5 text-base font-semibold text-btc-black transition hover:bg-btc-white sm:w-auto sm:self-start">
          {start} <span aria-hidden="true">→</span>
        </button>
      ) : null}
    </div>
  );
}
