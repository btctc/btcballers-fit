"use client";

import { useEffect, useState } from "react";
import { loadProgress, mergeProgress, saveProgress } from "@/lib/backup";
import { APP_HOST, APP_NAME, hostKind } from "@/lib/domains";
import { hasProgress, MOVED_KEY, moveFragment, readMove } from "@/lib/move";
import { loadMastery, rightNow } from "@/lib/training";

// BTC Ballers IQ lives at btcballers.training. This sits around every training page and
// handles the two halves of moving there:
//
// On the old address (btcballers.fit): an athlete with nothing saved is sent straight to the
// same page on the new address. An athlete with progress is asked first, and can bring it
// along in one tap. Nothing on the old address is ever deleted.
//
// On the new address: progress arriving in the link is checked, merged in and announced.
//
// On a preview link nothing happens, unless the address has ?as=fit, which shows the old
// address's behavior so it can be looked at before going live.

type State = "checking" | "show" | "ask" | "leaving";
const LATER_KEY = "btc-move-later";

const newHome = (path: string) => {
  const { protocol, port, hostname, search } = window.location;
  // on a preview the "new address" is the same address, so the flow can be tried end to end
  const host = hostKind(hostname) === "site" ? `${APP_HOST}${port ? `:${port}` : ""}` : window.location.host;
  const keep = new URLSearchParams(search);
  keep.delete("as");
  const q = keep.toString();
  return `${protocol}//${host}${path}${q ? `?${q}` : ""}`;
};

export default function MoveGate({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>("checking");
  const [arrived, setArrived] = useState<string | null>(null);

  useEffect(() => {
    const { hostname, pathname, search, hash } = window.location;
    const kind = hostKind(hostname);
    const acting = kind === "site" || (kind === "other" && new URLSearchParams(search).get("as") === "fit");

    // arriving with progress in the link
    const carried = readMove(hash);
    if (carried && !acting) {
      loadMastery();
      const after = mergeProgress(loadProgress(), carried);
      const saved = saveProgress(after);
      window.history.replaceState(null, "", pathname + search); // take the data out of the address bar
      const terms = Object.keys(after.mastery.concepts).length;
      window.setTimeout(() => {
        setArrived(saved ? `Your progress is here. ${terms} ${terms === 1 ? "term" : "terms"} on record, with your stars and XP.` : "This device would not save your progress. Private browsing turns saving off.");
        setState("show");
      }, 0);
      return;
    }
    if (!acting) {
      window.setTimeout(() => setState("show"), 0);
      return;
    }
    // on the old address
    loadMastery();
    let moved = false;
    try {
      moved = !!window.localStorage.getItem(MOVED_KEY);
    } catch {
      moved = false;
    }
    let later = false;
    try {
      later = !!window.sessionStorage.getItem(LATER_KEY);
    } catch {
      later = false;
    }
    if (later) {
      window.setTimeout(() => setState("show"), 0);
      return;
    }
    if (moved || !hasProgress(loadProgress())) {
      window.setTimeout(() => setState("leaving"), 0);
      window.location.replace(newHome(pathname) + hash);
      return;
    }
    window.setTimeout(() => setState("ask"), 0);
  }, []);

  const move = () => {
    const fragment = moveFragment(loadProgress(), rightNow());
    if (!fragment) return; // too much to carry in a link: the backup file is the way
    try {
      window.localStorage.setItem(MOVED_KEY, String(rightNow()));
    } catch {
      // private browsing: the move still works, this address just will not remember it
    }
    setState("leaving");
    window.location.assign(newHome("/playbook") + fragment);
  };

  // "Not now": stop asking for the rest of this visit
  const later = () => {
    try {
      window.sessionStorage.setItem(LATER_KEY, "1");
    } catch {
      // private browsing: it will ask again on the next page load
    }
    setState("show");
  };

  if (state === "checking" || state === "leaving") return <div className="min-h-[60vh]" aria-busy="true" />;

  if (state === "ask") {
    const tooBig = moveFragment(loadProgress(), rightNow()) === null;
    const main = "inline-flex min-h-[3rem] items-center justify-center bg-btc-orange px-5 text-base font-semibold text-btc-black transition-colors duration-150 hover:bg-btc-white";
    const plain = "inline-flex min-h-[3rem] items-center justify-center border border-white/25 px-5 text-base font-semibold transition-colors duration-150 hover:border-btc-orange hover:text-btc-orange";
    return (
      <div className="mx-auto max-w-2xl px-5 pb-20 pt-8">
        <div className="border-2 border-btc-orange bg-btc-black p-5 md:p-8">
          <div className="label text-btc-orange">New address</div>
          <h1 className="display mt-2 text-4xl md:text-6xl">{APP_NAME} has a new home.</h1>
          <p className="mt-3 text-lg leading-relaxed text-btc-white/90">
            It now lives at <span className="font-semibold text-btc-white">{APP_HOST}</span>. You have progress saved on this address. Bring it with you so you do not start over.
          </p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            {tooBig ? null : (
              <button type="button" onClick={move} className={main}>
                Move my progress <span aria-hidden="true" className="ml-1">→</span>
              </button>
            )}
            <a href="/progress#backup" onClick={later} className={tooBig ? main : plain}>
              Save a backup file instead
            </a>
            <button type="button" onClick={later} className={plain}>
              Not now
            </button>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-btc-white/65">
            Moving carries your terms, stars and XP in the link itself. It is not sent to any server. Nothing is deleted from this address. The backup file also carries your answer history.
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      {arrived ? (
        <div role="status" className="mx-auto mt-4 max-w-6xl px-5">
          <div className="flex items-center justify-between gap-3 border border-emerald-400/60 bg-emerald-400/10 px-4 py-3 text-base font-semibold text-emerald-200">
            <span>{arrived}</span>
            <button type="button" onClick={() => setArrived(null)} className="min-h-[2.75rem] shrink-0 px-2 text-sm underline underline-offset-4">
              Close
            </button>
          </div>
        </div>
      ) : null}
      {children}
    </>
  );
}
