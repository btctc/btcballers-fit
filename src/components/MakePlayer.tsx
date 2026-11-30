"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Avatar from "@/components/Avatar";
import { device, listProfiles } from "@/lib/device";

// A new athlete does not know there is a player to make. This asks once, on Today, until they
// have set up their player or said "Later". It never blocks training.
// Coach T, 2026-11-30: "how does a person know to create a profile when they first click in?"
const LATER_KEY = "btc-make-player-later-v1"; // kept per athlete, like every other record

export default function MakePlayer() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => {
      const me = listProfiles().active;
      const untouched = !me.look && !me.number && /^Player \d+$/.test(me.name);
      setShow(untouched && !device.get(LATER_KEY));
    }, 0);
    return () => window.clearTimeout(id);
  }, []);
  if (!show) return null;
  return (
    <div className="mb-3 flex items-center gap-3 border-2 border-btc-orange bg-btc-orange/10 p-2.5" data-testid="make-player">
      <Avatar number="" face className="h-11 w-11 shrink-0 rounded-full bg-white" />
      <div className="min-w-0 flex-1">
        <div className="text-base font-semibold leading-tight">Make your player</div>
        <div className="text-sm leading-tight text-btc-white/75">Nickname, number and your own avatar.</div>
      </div>
      <Link href="/player?setup=1" className="inline-flex min-h-[2.75rem] shrink-0 items-center bg-btc-orange px-4 text-base font-semibold text-btc-black transition-colors duration-150 hover:bg-btc-white">
        Start
      </Link>
      <button
        type="button"
        onClick={() => {
          device.set(LATER_KEY, "1");
          setShow(false);
        }}
        className="min-h-[2.75rem] shrink-0 px-1 text-sm text-btc-white/70 underline underline-offset-4 hover:text-btc-orange"
      >
        Later
      </button>
    </div>
  );
}
