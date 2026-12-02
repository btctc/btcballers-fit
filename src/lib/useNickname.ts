"use client";

import { useMemo, useSyncExternalStore } from "react";
import { onProfileChange, parseRegistry, profilesRaw } from "@/lib/device";

// The nickname of the player on this device, or "" when nobody has named it yet.
// "Player 1" is the name a player has before anyone names it, so that one counts as no name.
export function useNickname(): string {
  const who = useSyncExternalStore(onProfileChange, profilesRaw, () => "");
  return useMemo(() => {
    const reg = parseRegistry(who || null);
    const me = reg.profiles.find((p) => p.id === reg.active) ?? reg.profiles[0];
    return me && !/^Player \d+$/.test(me.name) ? me.name : "";
  }, [who]);
}
