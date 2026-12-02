import { achievements, factsFrom, titleFor, type Achievement } from "@/lib/achievements";
import type { Progress } from "@/lib/backup";

// Share pictures (Coach T, 2026-12-02). The picture is made on the athlete's own device and
// handed to the phone's own share sheet, or saved as a file. Nothing is sent to us, and nothing
// counts who shared.

const n = (x: number) => x.toLocaleString("en-US");

// What the player share card shows, from the athlete's own record. Makes only, no attempts.
// Feelings check-ins are in the record and are never read here.
export function playerShareData(p: Progress, picked: string[]): { list: Achievement[]; title: string; badges: number; of: number; stats: { label: string; value: string }[]; featured: Achievement[] } {
  const list = achievements(p);
  const f = factsFrom(p);
  // the badges the athlete put on their card. With none picked, their three hardest earned badges,
  // so the picture is never half empty.
  const chosen = picked.flatMap((id) => list.filter((a) => a.id === id && a.earned)).slice(0, 3);
  const best = list.filter((a) => a.earned).sort((a, b) => b.tier - a.tier || (b.rank ?? 0) - (a.rank ?? 0)).slice(0, 3);
  return {
    list,
    title: titleFor(p),
    badges: list.filter((a) => a.earned).length,
    of: list.length,
    stats: [
      { label: "Makes", value: n(f.total) },
      { label: "Workouts", value: n(f.pullUp50 + f.btc150 + f.fiveSpot50 + f.gameAction100) },
      { label: "Days in a row", value: n(f.streak) },
    ],
    featured: chosen.length ? chosen : best,
  };
}

// a safe file name: btc-ballers-iq-tc-5000-makes-post.png
export function shareFileName(name: string, what: string, size: string): string {
  const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32);
  return ["btc-ballers-iq", slug(name), slug(what), slug(size)].filter(Boolean).join("-") + ".png";
}

export type ShareAssets = { logo: string; fonts: { family: string; weight: string; data: string }[] };

// The card as drawn on the page leans on the page for its fonts and its logo. A picture cannot,
// so both are put inside it. After this the SVG needs nothing from outside itself.
export function standalone(svg: string, assets: ShareAssets): string {
  const faces = assets.fonts.map((f) => `@font-face{font-family:'${f.family}';font-weight:${f.weight};src:url(${f.data}) format('woff2')}`).join("");
  const withLogo = svg.split('href="/logo.png"').join(`href="${assets.logo}"`);
  const open = withLogo.indexOf(">") + 1;
  return `${withLogo.slice(0, open)}<style>${faces}</style>${withLogo.slice(open)}`;
}
// true when the SVG still points at a file outside itself (it would draw with a hole in it)
export const pointsOutside = (svg: string): boolean => /(?:href|src)="(?!data:|#)[^"]+"|url\((?!['"]?(?:data:|#))/.test(svg);

// ---- in the browser only ----

const FONTS: { family: string; weight: string; url: URL }[] = [
  { family: "Anton", weight: "400", url: new URL("../app/fonts/anton-latin-400-normal.woff2", import.meta.url) },
  { family: "Inter", weight: "100 900", url: new URL("../app/fonts/inter-latin-wght-normal.woff2", import.meta.url) },
  { family: "JetBrains Mono", weight: "100 800", url: new URL("../app/fonts/jetbrains-mono-latin-wght-normal.woff2", import.meta.url) },
];
const asData = async (url: string): Promise<string> => {
  const got = await fetch(url);
  if (!got.ok) throw new Error(`could not read ${url}`);
  const blob = await got.blob();
  return await new Promise<string>((done, fail) => {
    const r = new FileReader();
    r.onload = () => done(String(r.result));
    r.onerror = () => fail(new Error("could not read a file"));
    r.readAsDataURL(blob);
  });
};
let kept: Promise<ShareAssets> | null = null;
// the logo and the three fonts, read once from this site and kept while the page is open
export function loadShareAssets(): Promise<ShareAssets> {
  kept ??= Promise.all([asData("/logo.png"), ...FONTS.map((f) => asData(f.url.href))]).then(([logo, ...data]) => ({ logo, fonts: FONTS.map((f, i) => ({ family: f.family, weight: f.weight, data: data[i] })) }));
  kept.catch(() => (kept = null));
  return kept;
}

const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms));
// Draw the SVG onto a canvas at full size and hand back a PNG. It is drawn twice: some phones
// draw the first pass before the fonts inside the picture are ready.
export async function toPng(svg: string, w: number, h: number): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no canvas");
    ctx.drawImage(img, 0, 0, w, h);
    await wait(150);
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    return await new Promise<Blob>((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error("no picture"))), "image/png"));
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Can this phone hand a picture to its own share sheet?
export function canSharePicture(file: File): boolean {
  return typeof navigator !== "undefined" && typeof navigator.share === "function" && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });
}
export function savePicture(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
