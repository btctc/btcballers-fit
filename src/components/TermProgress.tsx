"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { isLearned, MASTERED_BOX, parseStore } from "@/lib/mastery";
import { loadMastery, masteryRaw, onReadsChange, rightNow } from "@/lib/training";

// How this athlete is doing on one term, read from this device. Says nothing it does not know.
export default function TermProgress({ id }: { id: string }) {
  const raw = useSyncExternalStore(onReadsChange, masteryRaw, () => "");
  const [now] = useState(rightNow);
  useEffect(() => {
    loadMastery();
  }, []);
  const s = useMemo(() => parseStore(raw).concepts[id], [raw, id]);
  const line = !s
    ? "You have not been asked this one yet."
    : `${s.correct} of ${s.total} right. ${s.box >= MASTERED_BOX ? "Mastered." : isLearned(s) ? "Learned. Keep it up over time to master it." : "Still learning."}${now >= s.dueAt ? " Due for review." : ""}`;
  return (
    // The label sits on its own line, like the other labels on the page. Beside the sentence, a
    // long line wrapped back under the label and the spacing looked off (Coach T, 2026-12-01).
    <p className="text-base text-btc-white/85" aria-live="polite">
      <span className="label block text-btc-orange">You</span>
      <span className="mt-1 block">{line}</span>
    </p>
  );
}
