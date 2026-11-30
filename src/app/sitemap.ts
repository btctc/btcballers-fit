import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { APP_ORIGIN, hostKind, SITE_ORIGIN } from "@/lib/domains";
import { termPages } from "@/lib/playbookLinks";

// Each address lists only its own pages, so search engines never see the same page twice.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const kind = hostKind((await headers()).get("host"));
  const now = new Date();
  const site: MetadataRoute.Sitemap = [
    { url: SITE_ORIGIN, lastModified: now, priority: 1.0 },
    { url: `${SITE_ORIGIN}/programs`, lastModified: now, priority: 0.9 },
    { url: `${SITE_ORIGIN}/about`, lastModified: now, priority: 0.7 },
    { url: `${SITE_ORIGIN}/contact`, lastModified: now, priority: 0.7 },
  ];
  const app: MetadataRoute.Sitemap = [
    { url: `${APP_ORIGIN}/playbook`, lastModified: now, priority: 1.0 },
    { url: `${APP_ORIGIN}/install`, lastModified: now, priority: 0.9 },
    ...["play", "shots", "iq", "chalkboard", "lab", "study"].map((p) => ({ url: `${APP_ORIGIN}/${p}`, lastModified: now, priority: 0.8 })),
    // a page per term
    ...termPages.map((t) => ({ url: `${APP_ORIGIN}/study/${t.id}`, lastModified: now, priority: 0.6 })),
  ];
  // a preview link shows both, since every page works there
  return kind === "site" ? site : kind === "app" ? app : [...site, ...app];
}
