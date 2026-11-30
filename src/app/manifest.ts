import type { MetadataRoute } from "next";
import { APP_NAME } from "@/lib/domains";

// What a phone or laptop needs to install BTC Ballers IQ as an app. It is served only from
// btcballers.training (see routeFor in src/lib/domains.ts).
//
// id: never change this. It is how a device knows an update is the same app.
// scope "/": the training pages are not all under one folder (/playbook, /iq, /study ...), so
// the whole address is the app. Business pages on this address are sent to btcballers.fit.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/playbook",
    name: APP_NAME,
    short_name: APP_NAME,
    description: "Basketball IQ training from BTC Ballers: learn the terms, read the play and make the decision.",
    start_url: "/playbook",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#0A0A0A",
    theme_color: "#0A0A0A",
    categories: ["sports", "education"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-1024.png", sizes: "1024x1024", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
