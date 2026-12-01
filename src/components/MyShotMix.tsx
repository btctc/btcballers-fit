"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import ShotMix from "@/components/ShotMix";
import { accentFor } from "@/lib/colors";
import { DEFAULT_LOOK, onProfileChange, parseRegistry, profilesRaw } from "@/lib/device";
import { dayKey, onShotsChange, parseShots, shotsRaw } from "@/lib/shots";

// My shot mix on My progress (Coach T, 2026-12-01): the same graph as on Shots, all time only,
// in the athlete's jersey color. It reads the same makes, so the two can never disagree.
export default function MyShotMix() {
  const raw = useSyncExternalStore(onShotsChange, shotsRaw, () => "");
  const profiles = useSyncExternalStore(onProfileChange, profilesRaw, () => "");
  const store = useMemo(() => parseShots(raw || null), [raw]);
  const paint = useMemo(() => {
    const r = parseRegistry(profiles || null);
    return accentFor((r.profiles.find((p) => p.id === r.active) ?? r.profiles[0]).look ?? DEFAULT_LOOK);
  }, [profiles]);
  const [today, setToday] = useState("");
  useEffect(() => {
    const id = window.setTimeout(() => setToday(dayKey(new Date())), 0);
    return () => window.clearTimeout(id);
  }, []);
  return (
    <div className="flex" style={{ "--accent": paint.accent, "--accent-ink": paint.ink } as React.CSSProperties}>
      <ShotMix store={store} today={today} allTimeOnly className="flex w-full flex-col justify-center" />
    </div>
  );
}
