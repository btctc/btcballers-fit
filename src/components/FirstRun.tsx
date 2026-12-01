"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Avatar from "@/components/Avatar";
import { hasProgress, loadProgress } from "@/lib/backup";
import { inApp } from "@/lib/device";
import { isNewHere, skipSetup } from "@/lib/firstRun";
import { loadMastery } from "@/lib/training";

// The first thing a new athlete sees on Today, inside the installed app: make your player.
//
// In a browser tab a new athlete is told to install first instead. That is the panel at the top
// of every page (InstallFirst), so it is not repeated here.
//
//   brand new, in the app:     make your player, or just play
//   brand new, in a browser:   nothing here. The install panel is above, and Today is underneath.
//   already has progress:      a small "Make your player" line above training, nothing more
//   has a player, or said no:  nothing. Today as usual.

type Mode = "checking" | "welcome" | "nudge" | "none";

export default function FirstRun({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<Mode>("checking");
  useEffect(() => {
    const id = window.setTimeout(() => {
      loadMastery();
      setMode(!isNewHere() ? "none" : hasProgress(loadProgress()) ? "nudge" : inApp() ? "welcome" : "none");
    }, 0);
    return () => window.clearTimeout(id);
  }, []);
  const skip = () => {
    skipSetup();
    setMode("none");
  };
  const main = "inline-flex min-h-[3rem] items-center justify-center bg-btc-orange px-5 text-base font-semibold text-btc-black transition-colors duration-150 hover:bg-btc-white";

  if (mode === "welcome") {
    return (
      <section className="border-2 border-btc-orange bg-btc-black p-4 md:p-6" data-testid="welcome">
        <div className="flex items-center justify-between gap-3">
          <div className="label text-btc-orange">Welcome</div>
          {/* always in reach, for anyone who only wants to try it */}
          <button type="button" onClick={skip} className="min-h-[2.75rem] text-base font-semibold text-btc-white/85 underline underline-offset-4 hover:text-btc-orange">
            Just let me play
          </button>
        </div>
        <h2 className="display text-3xl md:text-5xl">Make your player.</h2>
        <div className="mt-3 border border-white/15 p-3">
          <div className="flex items-center gap-3">
            <Avatar number="" face className="h-11 w-11 shrink-0 rounded-full bg-white" />
            <div>
              <div className="text-lg font-semibold">Make your player</div>
              <p className="text-sm text-btc-white/80">Nickname, jersey number and your own avatar.</p>
            </div>
          </div>
          <Link href="/player?setup=1" className={`mt-2 ${main}`}>
            Make my player
          </Link>
        </div>
      </section>
    );
  }

  return (
    <>
      {mode === "nudge" ? (
        <div className="mb-3 flex items-center gap-3 border-2 border-btc-orange bg-btc-orange/10 p-2.5" data-testid="make-player">
          <Avatar number="" face className="h-11 w-11 shrink-0 rounded-full bg-white" />
          <div className="min-w-0 flex-1">
            <div className="text-base font-semibold leading-tight">Make your player</div>
            <div className="text-sm leading-tight text-btc-white/75">Nickname, number and your own avatar.</div>
          </div>
          <Link href="/player?setup=1" className="inline-flex min-h-[2.75rem] shrink-0 items-center bg-btc-orange px-4 text-base font-semibold text-btc-black transition-colors duration-150 hover:bg-btc-white">
            Start
          </Link>
          <button type="button" onClick={skip} className="min-h-[2.75rem] shrink-0 px-1 text-sm text-btc-white/70 underline underline-offset-4 hover:text-btc-orange">
            Later
          </button>
        </div>
      ) : null}
      {/* held back for one moment while the device is checked, so Today does not flash and vanish */}
      <div className={mode === "checking" ? "invisible" : ""}>{children}</div>
    </>
  );
}
