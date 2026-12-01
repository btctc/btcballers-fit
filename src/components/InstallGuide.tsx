"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ProgressBackup from "@/components/ProgressBackup";
import { hasProgress, loadProgress } from "@/lib/backup";
import { isUntouched, listProfiles } from "@/lib/device";
import { APP_NAME } from "@/lib/domains";
import { insideAnotherApp } from "@/lib/firstRun";

// How to put BTC Ballers IQ on a phone, tablet or computer. The steps for the device in hand
// are shown first. Where the browser offers its own install button, that button is used.
// Nothing here says the app works offline, because it does not yet.

type Device = "ios" | "android" | "mac-safari" | "desktop" | "other";
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

function detect(): Device {
  const ua = navigator.userAgent;
  const iPad = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1; // iPads say they are Macs
  if (/iPhone|iPad|iPod/.test(ua) || iPad) return "ios";
  if (/Android/.test(ua)) return "android";
  const safari = /Safari/.test(ua) && !/Chrome|Chromium|Edg|OPR|Firefox/.test(ua);
  if (/Macintosh/.test(ua) && safari) return "mac-safari";
  if (/Chrome|Chromium|Edg/.test(ua)) return "desktop";
  return "other";
}

// The buttons an iPhone shows, drawn here so the athlete knows what to look for.
type Icon = "dots" | "share" | "add";
type StepLine = string | { icon: Icon; text: string };
function StepIcon({ icon }: { icon: Icon }) {
  return (
    <svg viewBox="0 0 24 24" className="h-9 w-9 shrink-0 border border-white/25 bg-white/10 p-1.5 text-btc-white" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {icon === "dots" ? (
        <g fill="currentColor" stroke="none">
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </g>
      ) : icon === "share" ? (
        <>
          <path d="M12 15V3" />
          <path d="M8 7l4-4 4 4" />
          <path d="M6 11H5v9h14v-9h-1" />
        </>
      ) : (
        <>
          <rect x="4" y="4" width="16" height="16" rx="3" />
          <path d="M12 8v8M8 12h8" />
        </>
      )}
    </svg>
  );
}

const guides: { id: Device; name: string; steps: StepLine[] }[] = [
  {
    id: "ios",
    name: "iPhone and iPad",
    // Coach T installed it on his iPhone on 2026-11-30: three dots, then Share, then scroll.
    // Older iPhones show the Share button in the bar already, so step 1 is skipped there.
    steps: [
      { icon: "dots", text: "In Safari, tap the three dots at the bottom right. No dots? Go to step 2." },
      { icon: "share", text: "Tap Share. It is the square with an arrow pointing up." },
      { icon: "add", text: "Scroll down the list and tap Add to Home Screen." },
      "Tap Add at the top right. BTC Ballers IQ is now on your home screen. Open it from there.",
    ],
  },
  {
    id: "android",
    name: "Android phone or tablet",
    steps: ["Open this page in Chrome.", "Tap the Install button on this page. If you do not see one, tap the three dots at the top right.", "Tap Install app, or Add to Home screen.", "Tap Install. BTC Ballers IQ is now with your other apps."],
  },
  {
    id: "mac-safari",
    name: "Mac, using Safari",
    steps: ["Open this page in Safari.", "In the menu bar at the top, click File.", "Click Add to Dock.", "Click Add. BTC Ballers IQ is now in your Dock."],
  },
  {
    id: "desktop",
    name: "Computer or Chromebook, using Chrome or Edge",
    steps: ["Open this page in Chrome or Microsoft Edge.", "Click the Install button on this page. If you do not see one, look for the install icon at the right end of the address bar.", "Click Install. BTC Ballers IQ opens in its own window."],
  },
];

function Steps({ steps }: { steps: StepLine[] }) {
  return (
    <ol className="mt-3 space-y-3">
      {steps.map((s, i) => {
        const text = typeof s === "string" ? s : s.text;
        return (
          <li key={text} className="flex items-start gap-3 text-base leading-relaxed text-btc-white/90">
            <span className="mono mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center border border-btc-orange text-sm font-semibold text-btc-orange">{i + 1}</span>
            {typeof s === "string" ? null : <StepIcon icon={s.icon} />}
            <span>{text}</span>
          </li>
        );
      })}
    </ol>
  );
}

export default function InstallGuide() {
  const [device, setDevice] = useState<Device | null>(null);
  const [installed, setInstalled] = useState(false);
  const [offer, setOffer] = useState<InstallEvent | null>(null);
  const [has, setHas] = useState(false);
  const [note, setNote] = useState("");
  const [walled, setWalled] = useState(false); // opened inside another app's browser

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const onOffer = (e: Event) => {
      e.preventDefault(); // keep the browser's own banner away. The button on this page asks instead.
      setOffer(e as InstallEvent);
    };
    const onDone = () => {
      setInstalled(true);
      setOffer(null);
    };
    window.addEventListener("beforeinstallprompt", onOffer);
    window.addEventListener("appinstalled", onDone);
    const id = window.setTimeout(() => {
      setDevice(detect());
      setWalled(insideAnotherApp(navigator.userAgent));
      setInstalled(standalone);
      setHas(hasProgress(loadProgress()) || !isUntouched(listProfiles().active)); // a player counts, not only training
    }, 0);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("beforeinstallprompt", onOffer);
      window.removeEventListener("appinstalled", onDone);
    };
  }, []);

  const install = async () => {
    if (!offer) return;
    await offer.prompt();
    const { outcome } = await offer.userChoice;
    setNote(outcome === "accepted" ? "Installing. Look for BTC Ballers IQ with your other apps." : "No problem. You can install it any time from this page.");
    setOffer(null);
  };

  const mine = guides.find((g) => g.id === device);
  const rest = guides.filter((g) => g.id !== device);
  const main = "inline-flex min-h-[3rem] items-center justify-center bg-btc-orange px-5 text-base font-semibold text-btc-black transition-colors duration-150 hover:bg-btc-white";

  if (installed) {
    return (
      <div className="mt-6 border-2 border-emerald-400/70 bg-btc-black p-5">
        <p className="display text-3xl text-emerald-300">You are in the app.</p>
        <p className="mt-2 text-base leading-relaxed text-btc-white/85">
          {APP_NAME} is installed on this device. If you trained in a browser before, load your backup file below to bring your progress in.
        </p>
        <Link href="/playbook" className={`mt-4 ${main}`}>
          Start today&apos;s training <span aria-hidden="true" className="ml-1">→</span>
        </Link>
        <ProgressBackup hasProgress={has} />
      </div>
    );
  }

  return (
    <>
      {has ? (
        <section className="mt-6 border-2 border-btc-orange bg-btc-black p-5">
          <div className="label text-btc-orange">Before you install</div>
          <h2 className="display mt-1 text-3xl">Save your progress first.</h2>
          <p className="mt-2 text-base leading-relaxed text-btc-white/85">
            You have a player or training saved in this browser. The installed app starts empty, because it keeps its own storage. Save a backup file now, then load it inside the app after you install. Your player card comes with it.
          </p>
          <ProgressBackup hasProgress />
        </section>
      ) : null}

      {walled ? (
        <section className="mt-6 border-2 border-btc-orange bg-btc-black p-5" data-testid="open-in-browser">
          <div className="label text-btc-orange">One thing first</div>
          <h2 className="display mt-1 text-3xl">Open this in your real browser.</h2>
          <p className="mt-2 text-base leading-relaxed text-btc-white/85">
            You opened this link inside another app, like Instagram, Facebook, TikTok or Snapchat. That app cannot install {APP_NAME}. Tap the menu, usually three dots, and choose Open in Safari on an iPhone or Open in Chrome on Android. Then follow the steps below.
          </p>
        </section>
      ) : null}

      <section className="mt-6 border border-white/15 bg-btc-black p-5">
        {offer ? (
          <>
            <h2 className="display text-3xl">Ready to install.</h2>
            <p className="mt-2 text-base text-btc-white/85">Your browser can install {APP_NAME} right now.</p>
            <button type="button" onClick={install} className={`mt-4 ${main}`}>
              Install {APP_NAME}
            </button>
          </>
        ) : mine ? (
          <>
            <div className="label text-btc-orange">On this device</div>
            <h2 className="display mt-1 text-3xl">{mine.name}</h2>
            {device === "ios" ? <p className="mt-2 text-base text-btc-white/80">Four taps, one time. Apple does not let a website install itself with one button.</p> : null}
            <Steps steps={mine.steps} />
          </>
        ) : (
          <>
            <h2 className="display text-3xl">Pick your device below.</h2>
            <p className="mt-2 text-base text-btc-white/85">Installing works in Safari on Apple devices, and in Chrome or Edge everywhere else.</p>
          </>
        )}
        <p className="mt-3 min-h-[1.5rem] text-base font-semibold text-emerald-300" role="status">
          {note}
        </p>
        <p className="border-t border-white/10 pt-3 text-base leading-relaxed text-btc-white/85" data-testid="then-make-player">
          <span className="font-semibold text-btc-white">Then open the app and make your player there.</span> Not here in the browser. The app keeps its own storage, so a player made here does not move into it by itself.
        </p>
      </section>

      <section className="mt-6">
        <h2 className="label text-btc-orange">{mine || offer ? "Other devices" : "Steps for each device"}</h2>
        <div className="mt-2 space-y-2">
          {(offer ? guides : rest).map((g) => (
            <details key={g.id} className="border border-white/15 bg-btc-black">
              <summary className="flex min-h-[3rem] cursor-pointer items-center px-4 text-base font-semibold">{g.name}</summary>
              <div className="px-4 pb-4">
                <Steps steps={g.steps} />
              </div>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
