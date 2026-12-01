"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { onFirstRunChange, shouldInstallFirst, skipSetup } from "@/lib/firstRun";

// "Install the app first." The panel a brand new person sees at the top of every app page when
// they are in a browser tab, whichever page the shared link opened (Coach T, 2026-12-01).
//
// It is a panel, not a wall: the page is still there underneath, and one link lets anyone try
// the app in the browser. It is never shown inside the installed app, to anyone who already has
// a player or progress, or on the install page itself.
export default function InstallFirst() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const check = () => setShow(shouldInstallFirst());
    const id = window.setTimeout(check, 0);
    const off = onFirstRunChange(check);
    return () => {
      window.clearTimeout(id);
      off();
    };
  }, []);
  if (!show) return null;
  return (
    <section className="mx-auto max-w-6xl px-5 pt-4" aria-labelledby="install-first-title" data-testid="install-first">
      <div className="border-2 border-btc-orange bg-btc-black p-4 md:p-5">
        <div className="label text-btc-orange">Before you start</div>
        <h2 id="install-first-title" className="display mt-1 text-3xl md:text-5xl">
          Install the app first.
        </h2>
        <p className="mt-2 max-w-2xl text-base leading-relaxed text-btc-white/85">
          Put BTC Ballers IQ on your phone or computer, then make your player inside the app. It is free, with no app store. A player made here in the browser does not move into the app by itself.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">
          <Link href="/install" className="inline-flex min-h-[3rem] items-center justify-center bg-btc-orange px-5 text-base font-semibold text-btc-black transition-colors duration-150 hover:bg-btc-white">
            Show me how to install
          </Link>
          <button type="button" onClick={skipSetup} className="min-h-[2.75rem] text-base text-btc-white/80 underline underline-offset-4 hover:text-btc-orange">
            Try it in this browser first
          </button>
        </div>
      </div>
    </section>
  );
}
