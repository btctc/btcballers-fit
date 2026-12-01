"use client";

import { useEffect, useRef, useState } from "react";
import { backupFileName, hasProgress as anySaved, loadProgress, makeBackup, MAX_BACKUP_BYTES, mergeProgress, readBackup, saveProgress } from "@/lib/backup";
import { isUntouched, listProfiles, loadLogo, saveLogo, updateLook, updateProfile } from "@/lib/device";
import { loadMastery, rightNow } from "@/lib/training";

// Save progress to a file and load it on another device. This is how an athlete changes phones
// without an account. The file has answers, scores, makes and check-ins, and no name or email.
export default function ProgressBackup({ hasProgress }: { hasProgress: boolean }) {
  const [note, setNote] = useState<{ good: boolean; text: string } | null>(null);
  const picker = useRef<HTMLInputElement>(null);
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
    const file = new Blob([JSON.stringify(makeBackup(loadProgress(), now, { id: me.id, name: me.name, number: me.number, ...(me.look ? { look: me.look } : {}), ...(loadLogo() ? { logo: loadLogo() } : {}) }))], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = backupFileName(now);
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNote({ good: true, text: "Backup saved. Keep the file somewhere you can get to from your other device." });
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
    const before = loadProgress();
    const after = mergeProgress(before, result.backup);
    if (!saveProgress(after)) return setNote({ good: false, text: "This device would not save it. Private browsing turns saving off." });
    // the player card comes along too, unless this player already designed one here
    const mine = listProfiles().active;
    // a brand new player here takes the nickname and number from the file as well
    if (result.backup.athlete && isUntouched(mine) && (result.backup.athlete.name || result.backup.athlete.number)) updateProfile(mine.id, result.backup.athlete.name, result.backup.athlete.number);
    if (result.backup.athlete?.look && !mine.look) updateLook(mine.id, result.backup.athlete.look);
    if (result.backup.athlete?.logo && !loadLogo()) saveLogo(result.backup.athlete.logo);
    const terms = Object.keys(after.mastery.concepts).length;
    const added = after.reads.length - before.reads.length;
    const from = result.backup.athlete && result.backup.athlete.id !== listProfiles().active.id && result.backup.athlete.name ? ` It was saved by ${result.backup.athlete.name} and is now part of ${listProfiles().active.name}.` : "";
    setNote({ good: true, text: `Backup loaded.${from} ${terms} ${terms === 1 ? "term" : "terms"} on record now, ${added} ${added === 1 ? "answer" : "answers"} added. Nothing already on this device was removed.` });
  };

  return (
    <section aria-labelledby="backup" className="mt-10 border-t border-white/10 pt-6">
      <h2 id="backup" className="display text-2xl md:text-3xl">
        Changing devices?
      </h2>
      <p className="mt-2 max-w-2xl text-base text-btc-white/75">
        Your progress lives on this device. Save a backup file here, then load it on your new phone or laptop. The file holds your answers, scores, makes, session check-ins and your player card. No real name or email.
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
      <p className={`mt-3 min-h-[1.5rem] text-base font-semibold ${note?.good === false ? "text-red-300" : "text-emerald-300"}`} role="status">
        {note?.text ?? ""}
      </p>
    </section>
  );
}
