"use client";

import { useEffect, useState } from "react";

// Phone only: a bar above the quote ticker so each part of the Playbook is one tap away.
// It lights up the part you are in.
const stops = [
  { id: "quiz", label: "IQ Game" },
  { id: "plays", label: "5 on 5" },
  { id: "lab", label: "Lab" },
  { id: "glossary", label: "Study" },
] as const;

export default function PlaybookDock() {
  const [here, setHere] = useState<string | null>(null);

  useEffect(() => {
    const seen = new Map<string, number>();
    const watch = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0);
        // the part taking up the most of the screen wins
        let best: string | null = null;
        let most = 0;
        for (const s of stops) {
          const el = document.getElementById(s.id);
          const share = el ? (seen.get(s.id) ?? 0) * el.getBoundingClientRect().height : 0;
          if (share > most) {
            most = share;
            best = s.id;
          }
        }
        setHere(best);
      },
      { threshold: [0, 0.05, 0.2, 0.5, 0.8, 1] },
    );
    for (const s of stops) {
      const el = document.getElementById(s.id);
      if (el) watch.observe(el);
    }
    return () => watch.disconnect();
  }, []);

  return (
    <nav aria-label="Playbook sections" className="playbook-dock lg:hidden">
      <ul className="mx-auto grid h-full max-w-md grid-cols-4">
        {stops.map((s) => {
          const on = here === s.id;
          return (
            <li key={s.id} className="h-full">
              <a
                href={`#${s.id}`}
                aria-current={on ? "location" : undefined}
                className={`flex h-full flex-col items-center justify-center gap-1 text-[0.8rem] font-semibold transition ${on ? "text-btc-orange" : "text-btc-white/75"}`}
              >
                <span className={`h-1 w-6 rounded-full transition ${on ? "bg-btc-orange" : "bg-transparent"}`} aria-hidden="true" />
                {s.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
