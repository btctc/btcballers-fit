"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_MODE, MODE_KEY, modeById, type ClockModeId } from "@/lib/training";
import { device } from "@/lib/device";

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
    return modeById(device.get(MODE_KEY) ?? DEFAULT_MODE).id;
  } catch {
    return DEFAULT_MODE;
  }
};

export function useClockMode(): [ClockModeId, (id: ClockModeId) => void] {
  const mode = useSyncExternalStore(subscribe, read, () => DEFAULT_MODE);
  const set = (id: ClockModeId) => {
    try {
      device.set(MODE_KEY, id);
    } catch {
      // private browsing: the choice lasts for this visit only
    }
    window.dispatchEvent(new Event(EVENT));
  };
  return [mode, set];
}
