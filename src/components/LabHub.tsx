"use client";

import { useState } from "react";
import Link from "next/link";
import PnrLab from "@/components/PnrLab";
import { pnrLab, type Lab } from "@/lib/pnrLab";
import { sidePnrLab } from "@/lib/sidePnrLab";

// The Basketball Lab: pick a lab, then play it. Each lab is described as data, so adding one
// here is a line, not a new screen.
const labs: { lab: Lab; name: string; about: string; draft?: boolean }[] = [
  { lab: pnrLab, name: "Pick and Roll", about: "High ball screen. Six coverages." },
  { lab: sidePnrLab, name: "Side Pick and Roll", about: "Ball screen on the wing. Ice, Drop, Switch.", draft: true },
];

export default function LabHub() {
  const [on, setOn] = useState(0);
  return (
    <div>
      <div className="mb-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
        <div role="tablist" aria-label="Pick and Roll Labs" className="col-span-2 grid grid-cols-2 gap-2">
          {labs.map((l, i) => (
            <button
              key={l.lab.id}
              type="button"
              role="tab"
              aria-selected={on === i}
              onClick={() => setOn(i)}
              className={`border px-3 py-2.5 text-left transition ${on === i ? "border-btc-orange bg-btc-orange/10" : "border-white/15 hover:border-white/40"}`}
            >
              <span className="block text-base font-semibold">
                {l.name}
                {l.draft ? <span className="mono ml-2 border border-white/30 px-1 py-0.5 text-xs uppercase tracking-normal text-btc-white/70">New</span> : null}
              </span>
              <span className="mt-0.5 block text-xs leading-snug text-btc-white/65 sm:text-sm">{l.about}</span>
            </button>
          ))}
        </div>
        <Link href="/lab/3v3" className="min-h-[44px] border border-white/15 px-3 py-2.5 text-left transition hover:border-btc-orange focus-visible:outline focus-visible:outline-btc-orange">
          <span className="block text-base font-semibold">3 on 3 Lab</span>
          <span className="mt-0.5 block text-xs leading-snug text-btc-white/65 sm:text-sm">Six possessions. Play both sides.</span>
        </Link>
        <Link href="/lab/3v3/opponent" className="min-h-[44px] border border-btc-orange/40 px-3 py-2.5 text-left transition hover:border-btc-orange focus-visible:outline focus-visible:outline-btc-orange">
          <span className="block text-base font-semibold">3 on 3 vs. CPU</span>
          <span className="mt-0.5 block text-xs leading-snug text-btc-white/65 sm:text-sm">Ranked and practice.</span>
        </Link>
      </div>
      {/* the key makes each lab start clean when the athlete switches */}
      <PnrLab key={labs[on].lab.id} lab={labs[on].lab} />
    </div>
  );
}
