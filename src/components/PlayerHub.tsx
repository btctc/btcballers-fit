"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { addProfile, MAX_NAME, MAX_PROFILES, onProfileChange, parseRegistry, profilesRaw, switchProfile, updateProfile } from "@/lib/device";

// My Player: who is training on this device. Each athlete has their own separate progress,
// makes and check-ins. A nickname and a jersey number are all it asks for.

export default function PlayerHub() {
  const raw = useSyncExternalStore(onProfileChange, profilesRaw, () => "");
  const reg = useMemo(() => parseRegistry(raw || null), [raw]);
  const me = reg.profiles.find((p) => p.id === reg.active) ?? reg.profiles[0];
  const [edit, setEdit] = useState<{ name: string; number: string } | null>(null);
  const [adding, setAdding] = useState<{ name: string; number: string } | null>(null);
  const [note, setNote] = useState("");
  const field = "min-h-[2.75rem] w-full border border-white/25 bg-btc-black px-3 text-base text-btc-white placeholder:text-btc-white/45";
  const main = "inline-flex min-h-[2.75rem] items-center justify-center bg-btc-orange px-5 text-base font-semibold text-btc-black transition-colors duration-150 hover:bg-btc-white disabled:opacity-40";
  const plain = "inline-flex min-h-[2.75rem] items-center justify-center border border-white/25 px-4 text-base font-semibold transition-colors duration-150 hover:border-btc-orange hover:text-btc-orange";
  const failed = "This device would not save. Private browsing turns saving off.";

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

      <section className="mt-5 border-2 border-btc-orange bg-btc-black p-5">
        <div className="label text-btc-orange">Training now</div>
        <div className="mt-2 flex items-center gap-4">
          <span className="display flex h-20 w-20 shrink-0 items-center justify-center bg-btc-orange text-5xl text-btc-black">{me.number || "#"}</span>
          <div className="min-w-0">
            <div className="display truncate text-4xl">{me.name}</div>
            <p className="text-sm text-btc-white/70">Everything you do is saved to this player, on this device only.</p>
          </div>
        </div>
        {edit ? (
          <form
            className="mt-4 grid gap-2 sm:grid-cols-[1fr_7rem_auto_auto]"
            onSubmit={(e) => {
              e.preventDefault();
              if (updateProfile(me.id, edit.name, edit.number)) setEdit(null);
              else setNote(failed);
            }}
          >
            <input className={field} value={edit.name} maxLength={MAX_NAME} onChange={(e) => setEdit({ ...edit, name: e.target.value })} aria-label="Nickname" placeholder="Nickname" />
            <input className={`mono ${field}`} value={edit.number} inputMode="numeric" maxLength={2} onChange={(e) => setEdit({ ...edit, number: e.target.value.replace(/\D/g, "") })} aria-label="Jersey number" placeholder="Number" />
            <button type="submit" className={main}>
              Save
            </button>
            <button type="button" onClick={() => setEdit(null)} className={plain}>
              Cancel
            </button>
          </form>
        ) : (
          <button type="button" onClick={() => setEdit({ name: me.name, number: me.number })} className={`mt-4 ${plain}`}>
            Change nickname or number
          </button>
        )}
        <p className="mt-3 text-sm text-btc-white/65">Use a nickname, not your full name.</p>
      </section>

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
