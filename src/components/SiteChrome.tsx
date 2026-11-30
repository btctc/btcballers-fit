"use client";

import { usePathname } from "next/navigation";
import AppShell from "@/components/AppShell";
import { isAppPath } from "@/lib/appRoutes";

// One site, two frames. Training pages get the app shell. Everything else gets the marketing
// site's menu and footer, which are passed in ready-made so they stay server-rendered.
export default function SiteChrome({ marketingNav, marketingFooter, children }: { marketingNav: React.ReactNode; marketingFooter: React.ReactNode; children: React.ReactNode }) {
  const path = usePathname();
  if (isAppPath(path)) return <AppShell>{children}</AppShell>;
  return (
    <>
      {marketingNav}
      <main className="min-h-screen">{children}</main>
      {marketingFooter}
    </>
  );
}
