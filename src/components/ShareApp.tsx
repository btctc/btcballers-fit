"use client";

import { useState } from "react";
import { APP_NAME, APP_ORIGIN } from "@/lib/domains";

// Send the app to a friend. Only the plain address is shared. Nothing about the athlete is in
// it: the link is the same for everyone, and progress never leaves the device by itself.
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
    <section className="mt-6 border border-white/15 bg-btc-black p-5">
      <h2 className="label text-btc-orange">Share with a friend</h2>
      <p className="mt-1 text-base text-btc-white/80">Sending the link shares the app, not you. Your nickname, player card, makes and progress stay on this device. Your friend starts with their own new player.</p>
      <button type="button" onClick={share} className="mt-3 inline-flex min-h-[2.75rem] items-center justify-center border border-white/25 px-4 text-base font-semibold transition-colors duration-150 hover:border-btc-orange hover:text-btc-orange">
        Share {APP_NAME}
      </button>
      <p className="mt-2 min-h-[1.25rem] text-sm font-semibold text-emerald-300" role="status">
        {note}
      </p>
    </section>
  );
}
