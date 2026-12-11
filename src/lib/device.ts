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

// How the athlete's player card looks. All of it is the athlete's own choice, and none of it
// leaves the device.
export const SKINS = ["#F6D7BD", "#EBC29C", "#D6A070", "#B97E50", "#8D5A36", "#5C3A22"] as const;
export const HAIRS = ["fade", "short", "curls", "afro", "braids", "locs", "bun", "ponytail", "long", "bald"] as const;
export type Hair = (typeof HAIRS)[number];
export type Look = { skin: number; hair: Hair; hairColor: string; band: boolean; c1: string; c2: string };
export const DEFAULT_LOOK: Look = { skin: 3, hair: "fade", hairColor: "#1B1410", band: false, c1: "#F7931A", c2: "#0A0A0A" };
const HEX = /^#[0-9a-fA-F]{6}$/;
export const cleanColor = (raw: unknown, or: string): string => (typeof raw === "string" && HEX.test(raw) ? raw.toUpperCase() : or);
export function cleanLook(raw: unknown): Look | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const l = raw as Record<string, unknown>;
  const skin = typeof l.skin === "number" && Number.isInteger(l.skin) && l.skin >= 0 && l.skin < SKINS.length ? l.skin : DEFAULT_LOOK.skin;
  const hair = (HAIRS as readonly string[]).includes(l.hair as string) ? (l.hair as Hair) : DEFAULT_LOOK.hair;
  return { skin, hair, hairColor: cleanColor(l.hairColor, DEFAULT_LOOK.hairColor), band: l.band === true, c1: cleanColor(l.c1, DEFAULT_LOOK.c1), c2: cleanColor(l.c2, DEFAULT_LOOK.c2) };
}

// A team logo the athlete picked from their own device. It is redrawn small as a plain PNG
// before it is kept (see shrinkLogo), so nothing but pixels is ever stored, and it is only ever
// shown as a picture. It never leaves the device except inside the athlete's own backup file.
export const LOGO_KEY = "btc-logo-v1";
export const MAX_LOGO_CHARS = 160_000; // about 120 KB of picture
const LOGO = /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/;
export const cleanLogo = (raw: unknown): string => (typeof raw === "string" && raw.length <= MAX_LOGO_CHARS && LOGO.test(raw) ? raw : "");

// id: where this athlete's records are kept on THIS device. The first athlete on every device is
//     "main", so an id alone cannot tell two athletes on two devices apart.
// uid: who the athlete is, everywhere. A long random string made once and carried in the backup
//     file, so a backup can be matched to its owner on any device. Nothing personal is in it.
export type Profile = { id: string; name: string; number: string; createdAt: number; look?: Look; uid?: string };
export const UID = /^[a-z0-9]{12,24}$/;
export const newUid = (): string => {
  const bytes = new Uint8Array(12);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => (b % 36).toString(36)).join("") + Date.now().toString(36).slice(-4);
};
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
      const look = cleanLook(p.look);
      const uid = typeof p.uid === "string" && UID.test(p.uid) && !profiles.some((q) => q.uid === p.uid) ? p.uid : undefined;
      profiles.push({ id: p.id, name: cleanName(p.name) || `Player ${profiles.length + 1}`, number: cleanNumber(p.number), createdAt: typeof p.createdAt === "number" && p.createdAt >= 0 ? p.createdAt : 0, ...(look ? { look } : {}), ...(uid ? { uid } : {}) });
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
    // every athlete has a permanent identity from the moment they exist (Codex review, 2026-11-30)
    const taken = new Set(r.profiles.map((p) => p.uid).filter(Boolean));
    const withIds = { ...r, profiles: r.profiles.map((p) => { if (p.uid) return p; let uid = newUid(); while (taken.has(uid)) uid = newUid(); taken.add(uid); return { ...p, uid }; }) };
    ls()!.setItem(REGISTRY_KEY, JSON.stringify(withIds));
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
  get(base: string, profileId?: string): string | null {
    try {
      return ls()?.getItem(keyFor(base, profileId ?? activeId())) ?? null;
    } catch {
      return null;
    }
  },
  // Save a record. false means the device would not save it, and the caller must say so.
  set(base: string, value: string, profileId?: string): boolean {
    try {
      const s = ls();
      if (!s) return false;
      s.setItem(keyFor(base, profileId ?? activeId()), value);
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
  names(match: RegExp, profileId?: string): string[] {
    const out: string[] = [];
    try {
      const s = ls();
      if (!s) return out;
      const id = profileId ?? activeId();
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
  const p: Profile = { id: newId(), name: cleanName(name) || `Player ${r.profiles.length + 1}`, number: cleanNumber(number), createdAt: now, uid: newUid() };
  return writeRegistry({ ...r, active: p.id, profiles: [...r.profiles, p] }) ? p : null;
}
export function updateProfile(id: string, name: string, number: string): boolean {
  const r = registry();
  if (!r.profiles.some((p) => p.id === id)) return false;
  return writeRegistry({ ...r, profiles: r.profiles.map((p) => (p.id === id ? { ...p, name: cleanName(name) || p.name, number: cleanNumber(number) } : p)) });
}
// Has this athlete set anything up yet? A fresh profile is "Player 1" with no number and no card.
// Give an athlete their permanent identity if they do not have one yet. Their records do not
// move and nothing else about them changes.
export function ensureUid(id: string): string {
  const r = registry();
  const p = r.profiles.find((q) => q.id === id);
  if (!p) return "";
  if (p.uid) return p.uid;
  const uid = newUid();
  return writeRegistry({ ...r, profiles: r.profiles.map((q) => (q.id === id ? { ...q, uid } : q)) }) ? uid : "";
}
// A brand new player on a new device takes the identity from their own backup file, so the two
// devices are the same athlete. Refused if another athlete on this device already has it.
export function adoptUid(id: string, uid: string): boolean {
  const r = registry();
  if (!UID.test(uid) || r.profiles.some((q) => q.uid === uid && q.id !== id) || !r.profiles.some((q) => q.id === id)) return false;
  return writeRegistry({ ...r, profiles: r.profiles.map((q) => (q.id === id ? { ...q, uid } : q)) });
}
export const isUntouched = (p: Profile): boolean => !p.look && !p.number && /^Player \d+$/.test(p.name);
// Is this the installed app, or a browser tab?
export const inApp = (): boolean => {
  try {
    return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  } catch {
    return false;
  }
};
export function updateLook(id: string, look: Look): boolean {
  const r = registry();
  const clean = cleanLook(look);
  if (!clean || !r.profiles.some((p) => p.id === id)) return false;
  return writeRegistry({ ...r, profiles: r.profiles.map((p) => (p.id === id ? { ...p, look: clean } : p)) });
}
// The logo of the athlete using the device now. "" when there is none.
export const loadLogo = (): string => cleanLogo(device.get(LOGO_KEY));
export function saveLogo(dataUrl: string): boolean {
  const clean = cleanLogo(dataUrl);
  if (!clean || !device.set(LOGO_KEY, clean)) return false;
  window.dispatchEvent(new Event(CHANGED));
  return true;
}
export function removeLogo(): boolean {
  const ok = device.remove(LOGO_KEY);
  window.dispatchEvent(new Event(CHANGED));
  return ok;
}
export function switchProfile(id: string): boolean {
  const r = registry();
  return r.profiles.some((p) => p.id === id) ? writeRegistry({ ...r, active: id }) : false;
}
