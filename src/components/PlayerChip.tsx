"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import { onProfileChange, parseRegistry, profilesRaw } from "@/lib/device";

// Who is training on this device right now. Always in the top bar, so nobody logs makes on a
// brother's or sister's record by mistake. Tapping it opens My Player.
export default function PlayerChip() {
  const raw = useSyncExternalStore(onProfileChange, profilesRaw, () => "");
  const me = useMemo(() => {
    const r = parseRegistry(raw || null);
    return r.profiles.find((p) => p.id === r.active) ?? r.profiles[0];
  }, [raw]);
  return (
    <Link href="/player" aria-label={`My Player: ${me.name}. Change athlete.`} className="inline-flex min-h-[2.75rem] max-w-[9.5rem] items-center gap-1.5 border border-white/20 px-2 text-sm font-semibold transition-colors duration-150 hover:border-btc-orange hover:text-btc-orange">
      <span className="mono flex h-6 min-w-[1.5rem] items-center justify-center bg-btc-orange px-1 text-xs font-bold text-btc-black">{me.number || "#"}</span>
      <span className="truncate">{me.name}</span>
    </Link>
  );
}
