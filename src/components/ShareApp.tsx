"use client";

import { useState } from "react";
import { APP_NAME, APP_ORIGIN } from "@/lib/domains";

// Send the app to a friend, from the line at the bottom of every training page. Nothing about the
// athlete is in it: the link is the same for everyone, and progress never leaves the device by
// itself.
//
// Coach T, 2026-12-01: the link opens the install page and the message says to install first, so
// a friend does not start making a player on the website and then find the app empty.
export const SHARE_LINK = `${APP_ORIGIN}/install`;
export const SHARE_TEXT = "Basketball IQ training from Coach T. Install it first, then make your player.";
export default function ShareApp() {
  const [note, setNote] = useState("");
  const share = async () => {
    const link = SHARE_LINK; // always the install page, never the page the athlete is on
    try {
      if (navigator.share) {
        await navigator.share({ title: APP_NAME, text: SHARE_TEXT, url: link });
        return;
      }
      await navigator.clipboard.writeText(link);
      setNote("Link copied. Paste it in a text or message. Tell them to install it first.");
    } catch {
      setNote(`Send them this address: ${link.replace("https://", "")}`); // they closed the share sheet, or copying is blocked
    }
  };
  return (
    <>
      <button type="button" onClick={share} className="underline underline-offset-4 hover:text-btc-orange">
        Share the app
      </button>
      <span className="mt-1 block text-btc-white/60">Your friend gets the install steps and starts their own player. Yours stays on your device.</span>
      {note ? (
        <span className="mt-1 block font-semibold text-emerald-300" role="status">
          {note}
        </span>
      ) : null}
    </>
  );
}
