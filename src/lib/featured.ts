// The three badges an athlete picks to show on their player card.
// Coach T, 2026-11-30: the athlete chooses what to show, but can only show what they earned.
// Only the ids are saved, on the device, with the rest of that athlete's record.
import { device } from "@/lib/device";

export const FEATURED_KEY = "btc-featured-v1";
export const MAX_FEATURED = 3;
const ID = /^[a-z0-9-]{2,40}$/;
const CHANGED = "btc-profile-changed"; // the same signal the player card already listens for

export function cleanFeatured(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((x): x is string => typeof x === "string" && ID.test(x)))].slice(0, MAX_FEATURED);
}
// Take a badge off if it is on. Put it on if there is room. With three on, nothing changes.
export function toggleFeatured(list: string[], id: string): string[] {
  if (list.includes(id)) return list.filter((x) => x !== id);
  return list.length >= MAX_FEATURED || !ID.test(id) ? list : [...list, id];
}
export const featuredRaw = (): string => device.get(FEATURED_KEY) ?? "";
export function parseFeatured(raw: string): string[] {
  try {
    return cleanFeatured(JSON.parse(raw || "[]"));
  } catch {
    return [];
  }
}
export function saveFeatured(list: string[]): boolean {
  const ok = device.set(FEATURED_KEY, JSON.stringify(cleanFeatured(list)));
  window.dispatchEvent(new Event(CHANGED));
  return ok;
}
