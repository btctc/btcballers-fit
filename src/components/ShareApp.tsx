"use client";

import { useState } from "react";
import { APP_NAME, APP_ORIGIN } from "@/lib/domains";

// Send the app to a friend, from the line at the bottom of every training page. Only the plain
// address is shared. Nothing about the athlete is in it: the link is the same for everyone, and
// progress never leaves the device by itself.
export default function ShareApp() {
  const [note, setNote] = useState("");
  const share = async () => {
    const link = APP_ORIGIN; // always the plain address, never the page the athlete is on
    try {
      if (navigator.share) {
        await navigator.share({ title: APP_NAME, text: "Basketball IQ training from Coach T.", url: link });
        return;
      }
      await navigator.clipboard.writeText(link);
      setNote("Link copied. Paste it in a text or message.");
    } catch {
      setNote(`Send them this address: ${link.replace("https://", "")}`); // they closed the share sheet, or copying is blocked
    }
  };
  return (
    <>
      <button type="button" onClick={share} className="underline underline-offset-4 hover:text-btc-orange">
        Share the app
      </button>
      <span className="mt-1 block text-btc-white/60">Your friend gets the app and starts their own player. Yours stays on your device.</span>
      {note ? (
        <span className="mt-1 block font-semibold text-emerald-300" role="status">
          {note}
        </span>
      ) : null}
    </>
  );
}
