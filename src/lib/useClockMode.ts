"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_MODE, MODE_KEY, modeById, type ClockModeId } from "@/lib/training";

// The clock mode an athlete picked, shared by every game on the page and remembered in this browser.
const EVENT = "btc-clock-mode";
const subscribe = (fn: () => void) => {
  window.addEventListener(EVENT, fn);
  window.addEventListener("storage", fn);
  return () => {
    window.removeEventListener(EVENT, fn);
    window.removeEventListener("storage", fn);
  };
};
const read = (): ClockModeId => {
  try {
    return modeById(window.localStorage.getItem(MODE_KEY) ?? DEFAULT_MODE).id;
  } catch {
    return DEFAULT_MODE;
  }
};

export function useClockMode(): [ClockModeId, (id: ClockModeId) => void] {
  const mode = useSyncExternalStore(subscribe, read, () => DEFAULT_MODE);
  const set = (id: ClockModeId) => {
    try {
      window.localStorage.setItem(MODE_KEY, id);
    } catch {
      // private browsing: the choice lasts for this visit only
    }
    window.dispatchEvent(new Event(EVENT));
  };
  return [mode, set];
}
