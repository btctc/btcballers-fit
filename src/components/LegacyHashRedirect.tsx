"use client";

import { useEffect } from "react";
import { legacyTarget } from "@/lib/playbookRoutes";

// Old links such as /playbook#quiz still work. The part after the # never reaches the server,
// so this runs in the browser and sends the visitor to the page that part moved to.
export default function LegacyHashRedirect() {
  useEffect(() => {
    const go = () => {
      const to = legacyTarget(window.location.hash);
      // a full page load, so a link to one term still lands on it and lights it up
      if (to) window.location.replace(to);
    };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, []);
  return null;
}
