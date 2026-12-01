"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import PlayerCard from "@/components/PlayerCard";
import { achievements, titleFor, type Achievement } from "@/lib/achievements";
import { parseFeatured, featuredRaw } from "@/lib/featured";
import { loadProgress } from "@/lib/backup";
import { loadLogo, onProfileChange, parseRegistry, profilesRaw } from "@/lib/device";
import { loadMastery } from "@/lib/training";

// The athlete's own player card, ready to drop onto any page. Tapping it opens My Player.
export default function MyCard() {
  const raw = useSyncExternalStore(onProfileChange, profilesRaw, () => "");
  const me = useMemo(() => {
    const r = parseRegistry(raw || null);
    return r.profiles.find((p) => p.id === r.active) ?? r.profiles[0];
  }, [raw]);
  const pickedRaw = useSyncExternalStore(onProfileChange, featuredRaw, () => "");
  const [got, setGot] = useState<{ title: string; badges: number; of: number; logo: string; featured: Achievement[] }>({ title: "Tryout", badges: 0, of: 45, logo: "", featured: [] });
  useEffect(() => {
    const id = window.setTimeout(() => {
      loadMastery();
      const p = loadProgress();
      const list = achievements(p);
      const picked = parseFeatured(pickedRaw);
      setGot({ title: titleFor(p), badges: list.filter((a) => a.earned).length, of: list.length, logo: loadLogo(), featured: picked.flatMap((id) => list.filter((a) => a.id === id && a.earned)) });
    }, 0);
    return () => window.clearTimeout(id);
  }, [raw, pickedRaw]);
  return (
    <Link href="/player" aria-label={`My Player: ${me.name}. Open my player card.`} className="block transition-opacity duration-150 hover:opacity-90">
      <PlayerCard me={me} title={got.title} badges={got.badges} of={got.of} logo={got.logo} featured={got.featured} compact />
    </Link>
  );
}
