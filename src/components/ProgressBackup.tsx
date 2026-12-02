"use client";

import { useEffect, useRef, useState } from "react";
import { backupFileName, hasProgress as anySaved, loadProgress, makeBackup, MAX_BACKUP_BYTES, mergeProgress, readBackup, saveProgress, whoseBackup, withoutCheckins, type Backup } from "@/lib/backup";
import { dayKey, foldOld, MAX_CHECKINS_A_DAY, mergeShotsChecked } from "@/lib/shots";
import { adoptUid, ensureUid, isUntouched, listProfiles, loadLogo, saveLogo, updateLook, updateProfile } from "@/lib/device";
import { featuredRaw, parseFeatured, saveFeatured } from "@/lib/featured";
import { loadMastery, rightNow } from "@/lib/training";

// Save progress to a file and load it on another device. This is how an athlete changes phones
// without an account. The file has answers, scores, makes and check-ins, and no name or email.
//
// simple: just the Save button, for the install page. Someone meeting the app for the first time
// does not need the "Changing devices?" story, Load, or the private notes choice there (Coach T,
// 2026-12-01). Private notes stay out of the file, which is the safe default. The full version is
// still on My progress and inside the installed app.
export default function ProgressBackup({ hasProgress, simple = false }: { hasProgress: boolean; simple?: boolean }) {
  const [note, setNote] = useState<{ good: boolean; text: string } | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  // Codex review, 2026-11-30: the athlete chooses whether their private notes go in the file.
  // Private by default: the notes stay out unless the athlete turns this on.
  const [withNotes, setWithNotes] = useState(false);
  // a file that belongs to someone else waits here until the athlete says yes or no
  const [waiting, setWaiting] = useState<Backup | null>(null);
  // makes in the shot tracker count as progress too, even before any training
  const [found, setFound] = useState(false);
  useEffect(() => {
    // a player that has been set up is worth backing up, even before any training
    const id = window.setTimeout(() => setFound(anySaved(loadProgress()) || !isUntouched(listProfiles().active)), 0);
    return () => window.clearTimeout(id);
  }, [note]);
  const plain = "border border-white/25 px-4 py-2.5 text-base font-semibold transition hover:border-btc-orange hover:text-btc-orange";

  const save = () => {
    loadMastery(); // make sure older progress has been carried into the record first
    const now = rightNow();
    const me = listProfiles().active;
    const uid = ensureUid(me.id); // who this athlete is on every device
    const featured = parseFeatured(featuredRaw());
    const mine = withNotes ? loadProgress() : withoutCheckins(loadProgress());
    const text = JSON.stringify(makeBackup(mine, now, { id: me.id, name: me.name, number: me.number, ...(me.look ? { look: me.look } : {}), ...(loadLogo() ? { logo: loadLogo() } : {}), ...(uid ? { uid } : {}), ...(featured.length ? { featured } : {}) }));
    // Read the file back the way loading it would, before handing it over. A backup that would
    // not load is not a backup, and the athlete must not walk away thinking they have one.
    if (!readBackup(text).ok) return setNote({ good: false, text: "This backup was not saved, because it would not load back. Your progress on this device is safe. Tell Coach T." });
    const file = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = backupFileName(now);
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNote({ good: true, text: simple ? "Backup saved. Load it inside the app after you install." : `Backup saved${withNotes ? "" : ", without your How do I feel? notes"}. Keep the file somewhere you can get to from your other device.` });
  };

  const load = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_BACKUP_BYTES) return setNote({ good: false, text: "That file is too big to be a progress backup." });
    let text = "";
    try {
      text = await file.text();
    } catch {
      return setNote({ good: false, text: "That file could not be opened." });
    }
    const result = readBackup(text);
    if (!result.ok) return setNote({ good: false, text: result.why });
    loadMastery();
    const me = listProfiles().active;
    // one athlete, one player: a file that belongs to another player already on this device goes to them
    const twin = result.backup.athlete?.uid ? listProfiles().all.find((p) => p.uid === result.backup.athlete!.uid && p.id !== me.id) : undefined;
    if (twin) return setNote({ good: false, text: `This backup belongs to ${twin.name}, who is already a player on this device. Switch to ${twin.name} in My Player, then load it there.` });
    const owner = whoseBackup(result.backup.athlete, { uid: me.uid, name: me.name, number: me.number, untouched: isUntouched(me), hasProgress: anySaved(loadProgress()) });
    // someone else's file, or one that does not say whose it is: nothing is added until they say yes
    if (owner === "other") {
      setNote(null);
      return setWaiting(result.backup);
    }
    apply(result.backup, owner === "new");
  };

  // Put a checked file together with what is on the device. `setUp` is a brand new player here
  // taking the file's athlete as their own.
  const apply = (backup: Backup, setUp: boolean) => {
    setWaiting(null);
    const before = loadProgress();
    // what the merge of the makes has to decide is worked out first, so it can be said and not done quietly
    const today = dayKey(new Date());
    const makes = mergeShotsChecked(foldOld(before.shots, today), foldOld(backup.shots, today));
    if (makes.over) return setNote({ good: false, text: "This backup was not loaded, and nothing on this device was changed. Together, this device and the file hold more makes than one record can keep. Tell Coach T, so nothing gets lost." });
    const after = mergeProgress(before, backup, today);
    if (!saveProgress(after)) return setNote({ good: false, text: "This device would not save all of it, so nothing on this device was changed. Private browsing turns saving off, and a full device can too. Free some space and load the file again." });
    const mine = listProfiles().active;
    const from = backup.athlete;
    if (from && setUp) {
      if (from.name || from.number) updateProfile(mine.id, from.name, from.number);
      if (from.uid) adoptUid(mine.id, from.uid);
    }
    // the player card comes along too, unless this player already designed one here
    if (from?.look && !mine.look) updateLook(mine.id, from.look);
    if (from?.logo && !loadLogo()) saveLogo(from.logo);
    if (from?.featured?.length && !parseFeatured(featuredRaw()).length) saveFeatured(from.featured);
    // read everything back: say so if any part of the player card did not stick
    const now = listProfiles().active;
    const missed = [
      from && setUp && from.name && now.name !== from.name ? "nickname" : "",
      from?.look && !now.look ? "player design" : "",
      from?.logo && !loadLogo() ? "logo" : "",
      from?.featured?.length && !parseFeatured(featuredRaw()).length ? "featured badges" : "",
    ].filter(Boolean);
    if (missed.length) return setNote({ good: false, text: `Your makes and answers loaded, but this device did not save your ${missed.join(", ")}. Free some space and load the file again.` });
    const terms = Object.keys(after.mastery.concepts).length;
    const added = after.reads.length - before.reads.length;
    const who = !setUp && from?.name && from.name !== listProfiles().active.name ? ` It was saved by ${from.name} and is now part of ${listProfiles().active.name}.` : "";
    const extra = [
      makes.disagreed ? ` On ${makes.disagreed} old ${makes.disagreed === 1 ? "day" : "days"} the device and the file did not match, so the fuller count was kept.` : "",
      makes.checkins ? ` ${makes.checkins} ${makes.checkins === 1 ? "check-in was" : "check-ins were"} left out, because a day holds ${MAX_CHECKINS_A_DAY}.` : "",
    ].join("");
    setNote({ good: true, text: `Backup loaded.${who} ${terms} ${terms === 1 ? "term" : "terms"} on record now, ${added} ${added === 1 ? "answer" : "answers"} added. Nothing already on this device was removed.${extra}` });
  };

  if (simple)
    return (
      <div className="mt-4">
        <button type="button" onClick={save} className={`w-full sm:w-auto ${plain}`}>
          Save a backup file
        </button>
        <p className={`mt-3 min-h-[1.5rem] text-base font-semibold ${note?.good === false ? "text-red-300" : "text-emerald-300"}`} role="status">
          {note?.text ?? ""}
        </p>
      </div>
    );

  return (
    <section aria-labelledby="backup" className="mt-10 border-t border-white/10 pt-6">
      <h2 id="backup" className="display text-2xl md:text-3xl">
        Changing devices?
      </h2>
      <p className="mt-2 max-w-2xl text-base text-btc-white/75">
        Your progress lives on this device. Save a backup file here, then load it on your new phone or laptop. The file holds your answers, scores, makes, your player card and badges. No real name or email.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        {hasProgress || found ? (
          <button type="button" onClick={save} className={plain}>
            Save a backup file
          </button>
        ) : null}
        <button type="button" onClick={() => picker.current?.click()} className={plain}>
          Load a backup file
        </button>
        <input
          ref={picker}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          aria-label="Choose a backup file to load"
          onChange={(e) => {
            void load(e.target.files?.[0]);
            e.target.value = ""; // so the same file can be picked again
          }}
        />
      </div>
      <label className="mt-3 flex min-h-[2.75rem] cursor-pointer items-center gap-3 text-base text-btc-white/85">
        <input type="checkbox" checked={withNotes} onChange={(e) => setWithNotes(e.target.checked)} className="h-5 w-5 accent-btc-orange" />
        Include my private How do I feel? notes. Leave this off if anyone else will see the file.
      </label>
      {waiting ? (
        <div role="alertdialog" aria-labelledby="whose" className="mt-3 border-2 border-btc-orange bg-btc-orange/10 p-4" data-testid="backup-ask">
          <h3 id="whose" className="text-lg font-semibold">
            {waiting.athlete?.name ? `This backup is from ${waiting.athlete.name}${waiting.athlete.number ? ` #${waiting.athlete.number}` : ""}.` : "This backup does not say whose it is."}
          </h3>
          <p className="mt-1 text-base text-btc-white/85">
            You are training as <span className="font-semibold text-btc-white">{listProfiles().active.name}</span>. Loading it adds its makes and answers to {listProfiles().active.name}, and that cannot be undone. If it belongs to someone else, add a player in My Player first and load it there.
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <button type="button" onClick={() => setWaiting(null)} className="min-h-[2.75rem] bg-btc-orange px-4 text-base font-semibold text-btc-black">
              Do not load it
            </button>
            <button type="button" onClick={() => apply(waiting, false)} className={plain}>
              It is mine. Add it to {listProfiles().active.name}
            </button>
          </div>
        </div>
      ) : null}
      <p className={`mt-3 min-h-[1.5rem] text-base font-semibold ${note?.good === false ? "text-red-300" : "text-emerald-300"}`} role="status">
        {note?.text ?? ""}
      </p>
    </section>
  );
}
