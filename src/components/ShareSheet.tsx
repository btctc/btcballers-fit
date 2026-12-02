"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { AchievementShare, PlayerShare, SHARE_H, SHARE_W, type Size } from "@/components/ShareCard";
import { loadProgress } from "@/lib/backup";
import { onProfileChange, parseRegistry, profilesRaw } from "@/lib/device";
import { featuredRaw, parseFeatured } from "@/lib/featured";
import { canSharePicture, loadShareAssets, playerShareData, savePicture, shareFileName, standalone, toPng } from "@/lib/sharePicture";
import { loadMastery } from "@/lib/training";

// Share (Coach T, 2026-12-02). A button that opens the athlete's share picture: their player
// card, or one badge they earned. The picture is made on this device. Share hands it to the
// phone's own share sheet. Save picture puts the file on the device. Nothing is sent to us.
export type ShareWhat = { kind: "player" } | { kind: "badge"; id?: string; name?: string };
type Data = ReturnType<typeof playerShareData>;

const SIZES: { id: Size; label: string }[] = [
  { id: "post", label: "Post" },
  { id: "story", label: "Story" },
];
const pill = (on: boolean) => `min-h-[2.75rem] border px-4 text-base font-semibold transition-colors duration-150 ${on ? "border-btc-orange bg-btc-orange text-btc-black" : "border-white/30 hover:border-btc-orange hover:text-btc-orange"}`;
const main = "inline-flex min-h-[2.75rem] flex-1 items-center justify-center bg-btc-orange px-5 text-base font-semibold text-btc-black transition-colors duration-150 hover:bg-btc-white disabled:opacity-40";
const quiet = "inline-flex min-h-[2.75rem] flex-1 items-center justify-center border border-white/30 px-5 text-base font-semibold transition-colors duration-150 hover:border-btc-orange hover:text-btc-orange disabled:opacity-40";

function Dialog({ what, onClose }: { what: ShareWhat; onClose: () => void }) {
  const raw = useSyncExternalStore(onProfileChange, profilesRaw, () => "");
  const me = useMemo(() => {
    const reg = parseRegistry(raw || null);
    return reg.profiles.find((p) => p.id === reg.active) ?? reg.profiles[0];
  }, [raw]);
  const [data, setData] = useState<Data | null>(null);
  const [size, setSize] = useState<Size>("post");
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const holder = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  // the athlete's own record, read on this device when the picture is asked for
  useEffect(() => {
    const id = window.setTimeout(() => {
      loadMastery();
      setData(playerShareData(loadProgress(), parseFeatured(featuredRaw())));
      panel.current?.focus();
    }, 0);
    return () => window.clearTimeout(id);
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);

  const badge = what.kind === "badge" && data ? data.list.find((a) => a.earned && (a.id === what.id || a.name === what.name)) : undefined;
  const ready = Boolean(data && me && (what.kind === "player" || badge));
  const subject = what.kind === "player" ? "player card" : (badge?.name ?? "badge");

  // Make the PNG as soon as the card is drawn, so Share can hand it over the moment it is tapped.
  // A phone only opens its share sheet straight from a tap.
  useEffect(() => {
    if (!ready || !me) return;
    let gone = false;
    const id = window.setTimeout(async () => {
      setFile(null);
      setNote("");
      try {
        const svg = holder.current?.querySelector("svg");
        if (!svg) throw new Error("no card");
        const text = standalone(new XMLSerializer().serializeToString(svg), await loadShareAssets());
        const png = await toPng(text, SHARE_W, SHARE_H[size]);
        if (!gone) setFile(new File([png], shareFileName(me.name, subject, size), { type: "image/png" }));
      } catch {
        if (!gone) setNote("The picture could not be made. Close this and try again.");
      }
    }, 60);
    return () => {
      gone = true;
      window.clearTimeout(id);
    };
  }, [ready, me, size, subject]);

  const share = async () => {
    if (!file) return;
    try {
      await navigator.share({ files: [file], title: "BTC Ballers IQ", text: "BTC Ballers IQ. btcballers.training" });
      setNote("Shared.");
    } catch (e) {
      // closing the share sheet is not a problem. Anything else, offer the file.
      if (!(e instanceof DOMException && e.name === "AbortError")) setNote("Sharing did not open here. Use Save picture.");
    }
  };
  const save = () => {
    if (!file) return;
    savePicture(file);
    setNote("Saved. Look in your downloads or your photos.");
  };
  const sharable = file ? canSharePicture(file) : false;

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-black/85 p-2 sm:items-center" onClick={onClose} data-testid="share-sheet">
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Share" className="quiz-in my-2 w-full max-w-md border border-white/15 bg-btc-black p-3 text-left outline-none" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3">
          <span className="label text-btc-orange">Share</span>
          <button type="button" onClick={onClose} className="min-h-[2.75rem] px-3 text-sm font-semibold text-btc-white/75 hover:text-btc-orange">
            Close
          </button>
        </div>
        <div className="flex gap-2" role="group" aria-label="Picture size">
          {SIZES.map((s) => (
            <button key={s.id} type="button" aria-pressed={size === s.id} onClick={() => {
                // the picture in hand is the other size: drop it now, so it cannot be saved by mistake
                if (s.id !== size) setFile(null);
                setSize(s.id);
              }} className={pill(size === s.id)}>
              {s.label}
            </button>
          ))}
        </div>
        <div ref={holder} className={`share-preview mx-auto mt-3 ${size === "story" ? "max-w-[15rem]" : "max-w-[20rem]"}`} data-testid="share-preview">
          {ready && data && me ? (
            what.kind === "player" ? (
              <PlayerShare me={me} title={data.title} badges={data.badges} of={data.of} stats={data.stats} featured={data.featured} size={size} id="shp" />
            ) : (
              <AchievementShare me={me} title={data.title} badge={badge!} size={size} id="sha" />
            )
          ) : (
            <p className="py-10 text-center text-base text-btc-white/80">{data ? "Earn this badge first. Then you can share it." : "Getting your picture ready."}</p>
          )}
        </div>
        <div className="mt-3 flex gap-2">
          {sharable ? (
            <button type="button" onClick={share} disabled={!file} className={main} data-testid="share-go">
              Share
            </button>
          ) : null}
          <button type="button" onClick={save} disabled={!file} className={sharable ? quiet : main} data-testid="share-save">
            Save picture
          </button>
        </div>
        <p className="mt-2 min-h-[1.5rem] text-base font-semibold text-btc-orange" role="status" aria-live="polite" data-testid="share-note">
          {note || (ready && !file ? "Making your picture." : "")}
        </p>
        <p className="mt-1 text-sm leading-snug text-btc-white/70">This picture is made on your device. It shows your nickname, number and badges. Nothing is sent to us.</p>
      </div>
    </div>
  );
}

export default function ShareButton({ what, className, children }: { what: ShareWhat; className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={btn} type="button" onClick={() => setOpen(true)} className={className} data-testid="share-open">
        {children}
      </button>
      {open ? (
        <Dialog
          what={what}
          onClose={() => {
            setOpen(false);
            btn.current?.focus();
          }}
        />
      ) : null}
    </>
  );
}
