"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Avatar from "@/components/Avatar";
import { hasProgress, loadProgress } from "@/lib/backup";
import { device, inApp, isUntouched, listProfiles } from "@/lib/device";
import { loadMastery } from "@/lib/training";

// The first thing a new athlete sees on Today.
//
// Coach T, 2026-11-30: someone made a player in the browser, then installed the app, and the
// app started empty. So a new athlete is told up front: put the app on your device first, then
// make your player there. "Just let me play" skips it for anyone who only wants to try it.
//
//   brand new, in a browser:   Step 1 install, Step 2 make your player, or just play
//   brand new, in the app:     make your player, or just play
//   already has progress:      a small "Make your player" line above training, nothing more
//   has a player, or said no:  nothing. Today as usual.
const SKIP_KEY = "btc-make-player-later-v1"; // kept per athlete, like every other record

type Mode = "checking" | "welcome" | "nudge" | "none";

export default function FirstRun({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<Mode>("checking");
  const [app, setApp] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => {
      const fresh = isUntouched(listProfiles().active) && !device.get(SKIP_KEY);
      loadMastery();
      setApp(inApp());
      setMode(!fresh ? "none" : hasProgress(loadProgress()) ? "nudge" : "welcome");
    }, 0);
    return () => window.clearTimeout(id);
  }, []);
  const skip = () => {
    device.set(SKIP_KEY, "1");
    setMode("none");
  };
  const main = "inline-flex min-h-[3rem] items-center justify-center bg-btc-orange px-5 text-base font-semibold text-btc-black transition-colors duration-150 hover:bg-btc-white";
  const plain = "inline-flex min-h-[3rem] items-center justify-center border border-white/25 px-5 text-base font-semibold transition-colors duration-150 hover:border-btc-orange hover:text-btc-orange";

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
        <h2 className="display text-3xl md:text-5xl">{app ? "Make your player." : "Set up in two steps."}</h2>
        <ol className="mt-3 space-y-3">
          {app ? null : (
            <li className="border border-white/15 p-3">
              <div className="flex items-baseline gap-2">
                <span className="mono text-lg font-bold text-btc-orange">1</span>
                <span className="text-lg font-semibold">Put the app on your phone or computer</span>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-btc-white/80">Do this first. It is free, with no app store. Then make your player inside the app. A player made here in the browser does not move into the app by itself.</p>
              <Link href="/install" className={`mt-2 ${main}`}>
                Show me how to install
              </Link>
            </li>
          )}
          <li className="border border-white/15 p-3">
            <div className="flex items-center gap-3">
              <Avatar number="" face className="h-11 w-11 shrink-0 rounded-full bg-white" />
              <div>
                <div className="flex items-baseline gap-2">
                  {app ? null : <span className="mono text-lg font-bold text-btc-orange">2</span>}
                  <span className="text-lg font-semibold">Make your player</span>
                </div>
                <p className="text-sm text-btc-white/80">Nickname, jersey number and your own avatar.{app ? "" : " Best done inside the app."}</p>
              </div>
            </div>
            <Link href="/player?setup=1" className={`mt-2 ${app ? main : plain}`}>
              Make my player
            </Link>
          </li>
        </ol>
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
