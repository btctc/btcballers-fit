"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import TrophyCase from "@/components/TrophyCase";
import { achievements, type Achievement } from "@/lib/achievements";
import { loadProgress } from "@/lib/backup";
import { onProfileChange, profilesRaw } from "@/lib/device";
import { loadMastery } from "@/lib/training";

// The athlete's badge collection, worked out from their own record on this device.
export default function MyBadges() {
  const raw = useSyncExternalStore(onProfileChange, profilesRaw, () => "");
  const [list, setList] = useState<Achievement[]>([]);
  useEffect(() => {
    const id = window.setTimeout(() => {
      loadMastery();
      setList(achievements(loadProgress()));
    }, 0);
    return () => window.clearTimeout(id);
  }, [raw]);
  return list.length ? <TrophyCase list={list} /> : null;
}
