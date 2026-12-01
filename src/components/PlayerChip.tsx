"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import Avatar from "@/components/Avatar";
import { nearestVisible } from "@/lib/colors";
import { DEFAULT_LOOK, onProfileChange, parseRegistry, profilesRaw } from "@/lib/device";

// Who is training on this device right now. Always in the top bar, so nobody logs makes on a
// brother's or sister's record by mistake. Tapping it opens My Player.
// Coach T, 2026-11-30: it shows the athlete's own avatar, and the number tab wears their
// jersey colors. The name stays white so it can always be read on the dark bar.
export default function PlayerChip() {
  const raw = useSyncExternalStore(onProfileChange, profilesRaw, () => "");
  const me = useMemo(() => {
    const r = parseRegistry(raw || null);
    return r.profiles.find((p) => p.id === r.active) ?? r.profiles[0];
  }, [raw]);
  const look = me.look ?? DEFAULT_LOOK;
  return (
    <Link href="/player" aria-label={`My Player: ${me.name}. Change athlete.`} className="inline-flex min-h-[2.75rem] max-w-[11rem] items-center gap-1.5 border-2 px-1.5 text-sm font-semibold transition-opacity duration-150 hover:opacity-80" style={{ borderColor: nearestVisible(look.c1, "#0A0A0A", 3) }} data-testid="player-chip">
      <Avatar look={look} number="" face className="h-8 w-8 shrink-0 rounded-full bg-white" />
      <span className="mono flex h-6 min-w-[1.5rem] items-center justify-center px-1 text-xs font-bold" style={{ background: look.c1, color: nearestVisible(look.c2, look.c1), outline: "1px solid rgb(255 255 255 / 0.5)" }}>
        {me.number || "#"}
      </span>
      <span className="truncate max-[389px]:hidden">{me.name}</span>
    </Link>
  );
}
