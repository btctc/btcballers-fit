"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import PlayerCard from "@/components/PlayerCard";
import ShareButton from "@/components/ShareSheet";
import BadgeIcon from "@/components/BadgeIcon";
import { achievements, FAMILY_OF, titleFor, type Achievement } from "@/lib/achievements";
import { loadProgress } from "@/lib/backup";
import { addProfile, DEFAULT_LOOK, HAIRS, inApp, loadLogo, MAX_NAME, MAX_PROFILES, onProfileChange, parseRegistry, profilesRaw, removeLogo, saveLogo, SKINS, switchProfile, updateLook, updateProfile, type Look } from "@/lib/device";
import { shrinkLogo } from "@/lib/logo";
import { featuredRaw, parseFeatured } from "@/lib/featured";
import { loadMastery } from "@/lib/training";
import { onFirstRunChange, shouldInstallFirst } from "@/lib/firstRun";

const HAIR_NAMES: Record<(typeof HAIRS)[number], string> = { fade: "Fade", short: "Short", curls: "Curls", afro: "Afro", braids: "Braids", locs: "Locs", bun: "Bun", ponytail: "Ponytail", long: "Long", bald: "Bald" };
// Coach T, 2026-11-30: black curly and brown curly hair have to be easy to pick. These are one
// tap. Any other color is still there in the color box.
const HAIR_COLORS: [string, string][] = [["Black", "#1B1410"], ["Dark brown", "#3B2416"], ["Brown", "#6B4226"], ["Light brown", "#9A6B3F"], ["Blonde", "#D9B45B"], ["Red", "#A6452A"], ["Gray", "#9CA3AF"]];
const SKIN_NAMES = ["Tone 1", "Tone 2", "Tone 3", "Tone 4", "Tone 5", "Tone 6"];

// My Player: who is training on this device. Each athlete has their own separate progress,
// makes and check-ins. A nickname and a jersey number are all it asks for.

export default function PlayerHub() {
  const raw = useSyncExternalStore(onProfileChange, profilesRaw, () => "");
  const reg = useMemo(() => parseRegistry(raw || null), [raw]);
  const me = reg.profiles.find((p) => p.id === reg.active) ?? reg.profiles[0];
  const [edit, setEdit] = useState<{ name: string; number: string } | null>(null);
  const [adding, setAdding] = useState<{ name: string; number: string } | null>(null);
  const [note, setNote] = useState("");
  const [styling, setStyling] = useState(false);
  // A brand new person in a browser tab is told to install first (the panel at the top of the
  // page). Until they install, or tap "Try it in this browser first", the nickname and design
  // buttons are not offered here, so nobody sets up a player on the website by accident and then
  // finds the app empty (Coach T, 2026-12-01).
  const [installFirst, setInstallFirst] = useState(false);
  useEffect(() => {
    const check = () => setInstallFirst(shouldInstallFirst());
    const id = window.setTimeout(check, 0);
    const off = onFirstRunChange(check);
    return () => {
      window.clearTimeout(id);
      off();
    };
  }, []);
  // arriving from "Make your player" on Today: open the nickname box and the design choices
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("setup") !== "1") return;
    const id = window.setTimeout(() => {
      if (shouldInstallFirst()) return; // not in a browser tab, for someone brand new
      const first = parseRegistry(profilesRaw() || null);
      const who = first.profiles.find((p) => p.id === first.active) ?? first.profiles[0];
      setEdit({ name: /^Player \d+$/.test(who.name) ? "" : who.name, number: who.number });
      setStyling(true);
    }, 0);
    return () => window.clearTimeout(id);
  }, []);
  const [logoNote, setLogoNote] = useState("");
  const logoPicker = useRef<HTMLInputElement>(null);
  // the card's title and badges come from this athlete's own records, read on this device
  const [earned, setEarned] = useState<{ list: Achievement[]; title: string }>({ list: [], title: "" });
  const [logo, setLogo] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  useEffect(() => {
    const id = window.setTimeout(() => {
      loadMastery();
      const p = loadProgress();
      setEarned({ list: achievements(p), title: titleFor(p) });
      setLogo(loadLogo());
      setPicked(parseFeatured(featuredRaw()));
    }, 0);
    return () => window.clearTimeout(id);
  }, [raw]);
  const look = me.look ?? DEFAULT_LOOK;
  const setLook = (change: Partial<Look>) => {
    if (!updateLook(me.id, { ...look, ...change })) setNote("This device would not save. Private browsing turns saving off.");
  };
  const pickLogo = async (file: File | undefined) => {
    if (!file) return;
    const got = await shrinkLogo(file);
    if (!got.ok) return setLogoNote(got.why);
    const saved = saveLogo(got.dataUrl);
    if (saved) setLogo(got.dataUrl);
    setLogoNote(saved ? "Logo added. It stays on this device." : "This device would not save it.");
  };
  const swatch = "h-11 w-11 border-2 transition-colors duration-150";
  const pill = (on: boolean) => `min-h-[2.75rem] border px-3 text-base font-semibold transition-colors duration-150 ${on ? "border-btc-orange bg-btc-orange text-btc-black" : "border-white/25 hover:border-btc-orange hover:text-btc-orange"}`;
  const field = "min-h-[2.75rem] w-full border border-white/25 bg-btc-black px-3 text-base text-btc-white placeholder:text-btc-white/45";
  const main = "inline-flex min-h-[2.75rem] items-center justify-center bg-btc-orange px-5 text-base font-semibold text-btc-black transition-colors duration-150 hover:bg-btc-white disabled:opacity-40";
  const plain = "inline-flex min-h-[2.75rem] items-center justify-center border border-white/25 px-4 text-base font-semibold transition-colors duration-150 hover:border-btc-orange hover:text-btc-orange";
  const failed = "This device would not save. Private browsing turns saving off.";

  // One Save for everything on this page. Design choices are already kept as they are tapped,
  // so this saves the nickname and number if they are open, then closes up.
  const saveAll = () => {
    if (edit && !updateProfile(me.id, edit.name, edit.number)) return setNote(failed);
    setEdit(null);
    setStyling(false);
    setNote("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const [browser, setBrowser] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setBrowser(!inApp()), 0);
    return () => window.clearTimeout(id);
  }, []);

  // every screen reads the active athlete's records when it loads, so a switch starts clean
  // (a full page load on purpose, not an in-app move, so no screen keeps the last athlete's numbers)
  const fresh = () => window.location.assign(new URL("/playbook", window.location.origin).href);
  const use = (id: string) => {
    if (switchProfile(id)) fresh();
    else setNote(failed);
  };

  return (
    <div>
      <div className="label text-btc-orange">My Player</div>
      <h1 className="display mt-1 text-5xl md:text-7xl">Who is training?</h1>

      {/* While the athlete designs their player the card stays on screen, just under the top bar,
          so every change shows without scrolling back up (Coach T, 2026-11-30). */}
      <div className={styling || edit ? "sticky top-12 z-30 -mx-2 mt-5 bg-btc-black px-2 pb-2 pt-2" : "mt-5"} data-testid="card-holder">
        <PlayerCard me={me} title={earned.title || "Tryout"} badges={earned.list.filter((a) => a.earned).length} of={earned.list.length || 45} logo={logo} featured={picked.flatMap((id) => earned.list.filter((a) => a.id === id && a.earned))} compact={styling || !!edit} />
        {/* Save rides along with the card, so it is always in reach while changes are made */}
        {styling || edit ? (
          <button type="button" onClick={saveAll} className={`mt-2 w-full ${main}`}>
            Save
          </button>
        ) : (
          // Coach T, 2026-12-02: the card can be shared any time, as a picture made on this device
          <ShareButton what={{ kind: "player" }} className="mt-2 inline-flex min-h-[2.75rem] w-full items-center justify-center border border-white/30 px-5 text-base font-semibold transition-colors duration-150 hover:border-btc-orange hover:text-btc-orange">
            Share my card
          </ShareButton>
        )}
      </div>
      {installFirst ? (
        <p className="mt-3 border border-white/15 bg-btc-black p-3 text-base leading-relaxed text-btc-white/85" data-testid="player-waits">
          <span className="font-semibold text-btc-white">Make your player inside the app.</span> Install it first. The steps are one tap away, at the top of this page.
        </p>
      ) : browser ? (
        <p className="mt-3 border border-white/15 bg-btc-black p-3 text-sm leading-relaxed text-btc-white/80">
          <span className="font-semibold text-btc-white">Not in the app yet?</span> Put BTC Ballers IQ on your phone or computer first, then make your player there. A player made in the browser does not move into the app by itself.{" "}
          <a href="/install" className="font-semibold text-btc-orange underline underline-offset-4">
            How to install
          </a>
        </p>
      ) : null}

      <section className={`mt-3 border border-white/15 bg-btc-black p-4 ${installFirst ? "hidden" : ""}`} data-testid="player-setup">
        <p className="text-sm text-btc-white/70">Everything you do is saved to this player, on this device only.</p>
        {edit ? (
          <form
            className="mt-4 grid gap-2 sm:grid-cols-[1fr_7rem_auto]"
            onSubmit={(e) => {
              e.preventDefault();
              saveAll();
            }}
          >
            <input className={field} value={edit.name} maxLength={MAX_NAME} onChange={(e) => setEdit({ ...edit, name: e.target.value })} aria-label="Nickname" placeholder="Nickname" />
            <input className={`mono ${field}`} value={edit.number} inputMode="numeric" maxLength={2} onChange={(e) => setEdit({ ...edit, number: e.target.value.replace(/\D/g, "") })} aria-label="Jersey number" placeholder="Number" />
            <button type="button" onClick={() => setEdit(null)} className={plain}>
              Cancel
            </button>
          </form>
        ) : (
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <button type="button" onClick={() => setEdit({ name: me.name, number: me.number })} className={plain}>
              Change nickname or number
            </button>
            <button type="button" onClick={() => setStyling((s) => !s)} className={styling ? main : plain} aria-expanded={styling}>
              {styling ? "Done" : "Design my player"}
            </button>
          </div>
        )}
        {styling ? (
          <div className="mt-4 space-y-4 border-t border-white/10 pt-4">
            <fieldset>
              <legend className="label text-btc-orange">Skin</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {SKINS.map((hex, i) => (
                  <button key={hex} type="button" onClick={() => setLook({ skin: i })} aria-label={SKIN_NAMES[i]} aria-pressed={look.skin === i} className={`${swatch} ${look.skin === i ? "border-btc-orange" : "border-white/25"}`} style={{ background: hex }} />
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="label text-btc-orange">Hair</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {HAIRS.map((h) => (
                  <button key={h} type="button" onClick={() => setLook({ hair: h })} aria-pressed={look.hair === h} className={pill(look.hair === h)}>
                    {HAIR_NAMES[h]}
                  </button>
                ))}
                <button type="button" onClick={() => setLook({ band: !look.band })} aria-pressed={look.band} className={pill(look.band)}>
                  Headband
                </button>
              </div>
            </fieldset>
            <fieldset>
              <legend className="label text-btc-orange">Hair color</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {HAIR_COLORS.map(([name, hex]) => (
                  <button key={hex} type="button" onClick={() => setLook({ hairColor: hex })} aria-label={`${name} hair`} aria-pressed={look.hairColor === hex} className={`${swatch} ${look.hairColor === hex ? "border-btc-orange" : "border-white/25"}`} style={{ background: hex }} />
                ))}
              </div>
            </fieldset>
            <div className="grid gap-3 sm:grid-cols-3">
              {(
                [
                  ["hairColor", "Any hair color"],
                  ["c1", "Jersey color"],
                  ["c2", "Trim and number color"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center justify-between gap-3 border border-white/15 px-3 py-2 text-base font-semibold">
                  {label}
                  <input type="color" value={look[key]} onChange={(e) => setLook({ [key]: e.target.value })} className="h-11 w-14 cursor-pointer border border-white/25 bg-btc-black p-0.5" />
                </label>
              ))}
            </div>
            <div>
              <div className="label text-btc-orange">Team logo</div>
              <p className="mt-1 text-sm text-btc-white/70">Have a team logo? Add it to your card. Use a logo that is yours or your team&apos;s to use. It is kept on this device and is never sent anywhere.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" onClick={() => logoPicker.current?.click()} className={plain}>
                  {logo ? "Change logo" : "Add a logo"}
                </button>
                {logo ? (
                  <button
                    type="button"
                    onClick={() => {
                      removeLogo();
                      setLogo("");
                      setLogoNote("Logo removed.");
                    }}
                    className={plain}
                  >
                    Remove logo
                  </button>
                ) : null}
                <input
                  ref={logoPicker}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  aria-label="Choose a logo picture"
                  onChange={(e) => {
                    void pickLogo(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </div>
              <p className="mt-2 min-h-[1.25rem] text-sm font-semibold text-emerald-300" role="status">
                {logoNote}
              </p>
            </div>
          </div>
        ) : null}
        <p className="mt-3 text-sm text-btc-white/65">Use a nickname, not your full name.</p>
      </section>

      {/* Coach T, 2026-11-30: the badge collection lives in My progress. Here is what is earned so far. */}
      {earned.list.length ? (
        <section className="mt-6 border border-white/15 bg-btc-black p-4" aria-label="Badges" data-testid="badge-strip">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="display text-2xl">
              Badges <span className="mono text-lg text-btc-orange">{earned.list.filter((a) => a.earned).length}</span>
              <span className="text-lg text-btc-white/70"> of {earned.list.length}</span>
            </h2>
            <Link href="/progress#badges" className="inline-flex min-h-[2.75rem] items-center text-base font-semibold text-btc-orange underline underline-offset-4">
              See every badge
            </Link>
          </div>
          {earned.list.some((a) => a.earned) ? (
            <ul className="mt-2 flex flex-wrap gap-2">
              {earned.list
                .filter((a) => a.earned)
                .map((a) => (
                  <li key={a.id} title={a.name}>
                    <BadgeIcon family={FAMILY_OF[a.group]} icon={a.icon} rank={a.rank} ranks={a.ranks} bars={a.bars} level={a.level} levels={a.levels} tier={a.tier} state="earned" label={a.icon === "stack" ? `${a.target / 1000}K` : ""} mark={{ number: me.number, color: look.c1 }} className="h-16 w-16" />
                    <span className="sr-only">{a.name}</span>
                  </li>
                ))}
            </ul>
          ) : (
            <p className="mt-1 text-base text-btc-white/75">None yet. Track your makes or play the IQ Game to earn your first one.</p>
          )}
        </section>
      ) : null}

      {reg.profiles.length > 1 ? (
        <section className="mt-6">
          <h2 className="label text-btc-orange">Other players on this device</h2>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {reg.profiles
              .filter((p) => p.id !== me.id)
              .map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => use(p.id)} className="flex min-h-[3.5rem] w-full items-center gap-3 border border-white/15 bg-btc-black px-3 text-left transition-colors duration-150 hover:border-btc-orange" aria-label={`Switch to ${p.name}`}>
                    <span className="mono flex h-9 min-w-[2.25rem] items-center justify-center bg-white/15 px-1 text-base font-bold">{p.number || "#"}</span>
                    <span className="min-w-0 flex-1 truncate text-lg font-semibold">{p.name}</span>
                    <span className="text-sm text-btc-orange">Switch</span>
                  </button>
                </li>
              ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-6 border border-white/15 bg-btc-black p-5">
        <h2 className="label text-btc-orange">Sharing this device?</h2>
        <p className="mt-1 text-base text-btc-white/80">Add a player for each athlete. Each one keeps their own progress, makes and check-ins. Nobody sees or changes anyone else&apos;s.</p>
        {adding ? (
          <form
            className="mt-3 grid gap-2 sm:grid-cols-[1fr_7rem_auto_auto]"
            onSubmit={(e) => {
              e.preventDefault();
              const made = addProfile(adding.name, adding.number, Date.now());
              if (made) fresh();
              else setNote(reg.profiles.length >= MAX_PROFILES ? `This device already has ${MAX_PROFILES} players.` : failed);
            }}
          >
            <input className={field} value={adding.name} maxLength={MAX_NAME} onChange={(e) => setAdding({ ...adding, name: e.target.value })} aria-label="New player's nickname" placeholder="Nickname" autoFocus />
            <input className={`mono ${field}`} value={adding.number} inputMode="numeric" maxLength={2} onChange={(e) => setAdding({ ...adding, number: e.target.value.replace(/\D/g, "") })} aria-label="New player's jersey number" placeholder="Number" />
            <button type="submit" className={main} disabled={adding.name.trim().length < 1}>
              Add and start
            </button>
            <button type="button" onClick={() => setAdding(null)} className={plain}>
              Cancel
            </button>
          </form>
        ) : (
          <button type="button" onClick={() => setAdding({ name: "", number: "" })} disabled={reg.profiles.length >= MAX_PROFILES} className={`mt-3 ${plain}`}>
            Add a player
          </button>
        )}
      </section>

      <p className="mt-3 min-h-[1.5rem] text-base font-semibold text-red-300" role="status">
        {note}
      </p>
    </div>
  );
}
