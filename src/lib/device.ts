// Everything the app saves goes through this file.
//
// It is the one place that talks to the browser's storage, and the one place that knows which
// athlete is using the device. Each athlete profile has a permanent ID and its own separate set
// of records, so two athletes on one phone never see or change each other's progress.
//
// The first profile on a device uses the plain record names the app has always used, so nobody
// who trained before profiles existed has anything moved or migrated. Every profile added after
// that keeps its records under its own ID.
//
// Storage here is the browser's localStorage. The functions are small on purpose: if the app
// outgrows it, a different store can sit behind the same five functions.

export type Profile = { id: string; name: string; number: string; createdAt: number };
type Registry = { v: 1; active: string; profiles: Profile[] };

const REGISTRY_KEY = "btc-profiles-v1";
export const FIRST_ID = "main"; // the profile that owns the plain record names
export const MAX_PROFILES = 8;
export const MAX_NAME = 20;
const CHANGED = "btc-profile-changed";
const ID = /^[a-z0-9]{4,16}$/;

const ls = (): Storage | null => {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null; // storage switched off
  }
};

// Keep a name short and plain. It is shown on screen, never run or used as page content.
export const cleanName = (raw: unknown): string => (typeof raw === "string" ? raw.replace(/[<>&"'`\\\u0000-\u001f]/g, "").replace(/\s+/g, " ").trim().slice(0, MAX_NAME) : "");
export const cleanNumber = (raw: unknown): string => (typeof raw === "string" || typeof raw === "number" ? String(raw).replace(/\D/g, "").slice(0, 2) : "");

const firstProfile = (): Profile => ({ id: FIRST_ID, name: "Player 1", number: "", createdAt: 0 });

export function parseRegistry(raw: string | null): Registry {
  const fresh: Registry = { v: 1, active: FIRST_ID, profiles: [firstProfile()] };
  try {
    const r = JSON.parse(raw ?? "null");
    if (!r || r.v !== 1 || !Array.isArray(r.profiles)) return fresh;
    const seen = new Set<string>();
    const profiles: Profile[] = [];
    for (const p of r.profiles.slice(0, MAX_PROFILES)) {
      if (!p || typeof p.id !== "string" || !ID.test(p.id) || seen.has(p.id)) continue;
      seen.add(p.id);
      profiles.push({ id: p.id, name: cleanName(p.name) || `Player ${profiles.length + 1}`, number: cleanNumber(p.number), createdAt: typeof p.createdAt === "number" && p.createdAt >= 0 ? p.createdAt : 0 });
    }
    if (!seen.has(FIRST_ID)) profiles.unshift(firstProfile());
    return { v: 1, active: seen.has(r.active) || r.active === FIRST_ID ? r.active : FIRST_ID, profiles: profiles.slice(0, MAX_PROFILES) };
  } catch {
    return fresh;
  }
}

const registry = (): Registry => parseRegistry(ls()?.getItem(REGISTRY_KEY) ?? null);
const writeRegistry = (r: Registry): boolean => {
  try {
    ls()!.setItem(REGISTRY_KEY, JSON.stringify(r));
    window.dispatchEvent(new Event(CHANGED));
    return true;
  } catch {
    return false;
  }
};

// The name a record is really saved under, for the athlete using the device now.
export const keyFor = (base: string, profileId: string): string => (profileId === FIRST_ID ? base : `btc-p-${profileId}:${base}`);
const activeId = () => registry().active;

export const device = {
  // Read a record. null when there is none, or when storage is switched off.
  get(base: string): string | null {
    try {
      return ls()?.getItem(keyFor(base, activeId())) ?? null;
    } catch {
      return null;
    }
  },
  // Save a record. false means the device would not save it, and the caller must say so.
  set(base: string, value: string): boolean {
    try {
      const s = ls();
      if (!s) return false;
      s.setItem(keyFor(base, activeId()), value);
      return true;
    } catch {
      return false; // private browsing, or storage is full
    }
  },
  remove(base: string): boolean {
    try {
      ls()?.removeItem(keyFor(base, activeId()));
      return true;
    } catch {
      return false;
    }
  },
  // The plain names of every record this athlete has that match a pattern.
  names(match: RegExp): string[] {
    const out: string[] = [];
    try {
      const s = ls();
      if (!s) return out;
      const id = activeId();
      const prefix = id === FIRST_ID ? "" : `btc-p-${id}:`;
      for (let i = 0; i < s.length; i++) {
        const k = s.key(i);
        if (!k || !k.startsWith(prefix)) continue;
        if (id === FIRST_ID && k.startsWith("btc-p-")) continue; // another athlete's record
        const base = k.slice(prefix.length);
        if (match.test(base)) out.push(base);
      }
    } catch {
      // nothing readable
    }
    return out;
  },
};

// ---- athlete profiles ----

export const profilesRaw = (): string => ls()?.getItem(REGISTRY_KEY) ?? "";
export const onProfileChange = (fn: () => void) => {
  window.addEventListener(CHANGED, fn);
  window.addEventListener("storage", fn);
  return () => {
    window.removeEventListener(CHANGED, fn);
    window.removeEventListener("storage", fn);
  };
};
export const listProfiles = (): { active: Profile; all: Profile[] } => {
  const r = registry();
  return { active: r.profiles.find((p) => p.id === r.active) ?? r.profiles[0], all: r.profiles };
};
const newId = () => Array.from({ length: 10 }, () => "abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(Math.random() * 36)]).join("");

// Add an athlete and make them the one using the device. null when the limit is reached or
// the device would not save.
export function addProfile(name: string, number: string, now: number): Profile | null {
  const r = registry();
  if (r.profiles.length >= MAX_PROFILES) return null;
  const p: Profile = { id: newId(), name: cleanName(name) || `Player ${r.profiles.length + 1}`, number: cleanNumber(number), createdAt: now };
  return writeRegistry({ ...r, active: p.id, profiles: [...r.profiles, p] }) ? p : null;
}
export function updateProfile(id: string, name: string, number: string): boolean {
  const r = registry();
  if (!r.profiles.some((p) => p.id === id)) return false;
  return writeRegistry({ ...r, profiles: r.profiles.map((p) => (p.id === id ? { ...p, name: cleanName(name) || p.name, number: cleanNumber(number) } : p)) });
}
export function switchProfile(id: string): boolean {
  const r = registry();
  return r.profiles.some((p) => p.id === id) ? writeRegistry({ ...r, active: id }) : false;
}
