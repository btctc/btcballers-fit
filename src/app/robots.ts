import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { APP_ORIGIN, hostKind, SITE_ORIGIN } from "@/lib/domains";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const kind = hostKind((await headers()).get("host"));
  return {
    rules: [{ userAgent: "*", allow: "/" }],
    sitemap: `${kind === "app" ? APP_ORIGIN : SITE_ORIGIN}/sitemap.xml`,
  };
}
