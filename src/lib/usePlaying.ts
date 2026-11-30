"use client";

import { useEffect } from "react";

// Coach T, 2026-11-29: when a game or quiz starts, the quote bar goes away on phones so the
// play has the room. A game calls this with true while it is being played. The bar comes back
// when the game is left.
export function usePlaying(active: boolean) {
  useEffect(() => {
    if (!active) return;
    document.body.dataset.playing = "1";
    return () => {
      delete document.body.dataset.playing;
    };
  }, [active]);
}
