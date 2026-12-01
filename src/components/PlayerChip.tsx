/* eslint-disable @next/next/no-img-element -- the logo is a small picture kept on the device, not a file the site serves */
"use client";

import Link from "next/link";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import Avatar from "@/components/Avatar";
import { nearestVisible } from "@/lib/colors";
import { DEFAULT_LOOK, ensureUid, loadLogo, onProfileChange, parseRegistry, profilesRaw } from "@/lib/device";

// Who is training on this device right now. Always in the top bar, so nobody logs makes on a
// brother's or sister's record by mistake. Tapping it opens My Player.
// Coach T, 2026-11-30: it shows the athlete's own avatar, and the number tab wears their
// jersey colors. The name stays white so it can always be read on the dark bar.
// Later that day: the link to the website left the top bar (it is in the footer), so the chip
// is bigger and shows the athlete's logo when they have one.
export default function PlayerChip() {
  const raw = useSyncExternalStore(onProfileChange, profilesRaw, () => "");
  const me = useMemo(() => {
    const r = parseRegistry(raw || null);
    return r.profiles.find((p) => p.id === r.active) ?? r.profiles[0];
  }, [raw]);
  // an athlete from before identities existed gets theirs the first time the app opens
  useEffect(() => {
    if (me.uid) return;
    const id = window.setTimeout(() => ensureUid(me.id), 0);
    return () => window.clearTimeout(id);
  }, [me.id, me.uid]);
  const look = me.look ?? DEFAULT_LOOK;
  const logo = useSyncExternalStore(onProfileChange, loadLogo, () => "");
  return (
    <Link href="/player" aria-label={`My Player: ${me.name}. Change athlete.`} className="inline-flex min-h-[2.75rem] max-w-[17rem] items-center gap-2 border-2 px-2 text-base font-semibold transition-opacity duration-150 hover:opacity-80" style={{ borderColor: nearestVisible(look.c1, "#0A0A0A", 3) }} data-testid="player-chip">
      <Avatar look={look} number="" face className="h-9 w-9 shrink-0 rounded-full bg-white" />
      <span className="mono flex h-7 min-w-[1.75rem] items-center justify-center px-1 text-sm font-bold" style={{ background: look.c1, color: nearestVisible(look.c2, look.c1), outline: "1px solid rgb(255 255 255 / 0.5)" }}>
        {me.number || "#"}
      </span>
      <span className="truncate max-[389px]:hidden">{me.name}</span>
      {logo ? <img src={logo} alt="" className="h-7 w-7 shrink-0 object-contain" data-testid="chip-logo" /> : null}
    </Link>
  );
}
