"use client";

import { useId, useMemo, useSyncExternalStore } from "react";
import Avatar from "@/components/Avatar";
import { DEFAULT_LOOK, onProfileChange, parseRegistry, profilesRaw } from "@/lib/device";

// The athlete, drawn on a court as their own player's face. Coach T, 2026-12-02: in the Pick
// and Roll Lab "You" is the avatar, not an orange circle with a number, the same as the shooter
// in the shooting workouts. With no player made yet it is the default player.
// Use it as a face in CourtStage: faces={{ "1": <CourtFace /> }}.
export default function CourtFace() {
  const clip = useId();
  const raw = useSyncExternalStore(onProfileChange, profilesRaw, () => null);
  const look = useMemo(() => {
    const reg = parseRegistry(raw);
    return (reg.profiles.find((p) => p.id === reg.active) ?? reg.profiles[0])?.look ?? DEFAULT_LOOK;
  }, [raw]);
  return (
    <g data-testid="court-you">
      <clipPath id={clip}>
        <circle r="19" />
      </clipPath>
      <circle r="21" fill="#FFFFFF" stroke="#0A0A0A" strokeWidth="2" />
      <g clipPath={`url(#${clip})`}>
        <Avatar look={look} number="" face box={{ x: -20, y: -19, size: 40 }} />
      </g>
      <circle r="20" fill="none" stroke={look.c1} strokeWidth="3" />
    </g>
  );
}
