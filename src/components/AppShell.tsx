"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import PlayerChip from "@/components/PlayerChip";
import ShareApp from "@/components/ShareApp";
import { APP_STOPS, stopFor, type AppStop } from "@/lib/appRoutes";
import { APP_NAME, hostKind, SITE_HOST } from "@/lib/domains";

// The training app's own frame: a slim bar at the top, six destinations, and a way back to
// the BTC Ballers website. On a phone the destinations are a bar at the bottom. On a laptop
// they are a rail down the left side. While a game is being played on a phone the bottom bar
// steps aside and a Menu button in the top bar opens the same destinations, so the way
// out is always one tap away and the court keeps its room.

const icons: Record<AppStop["id"], React.ReactNode> = {
  // a target: what to work on today
  today: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="0.9" fill="currentColor" />
    </>
  ),
  // a hoop: backboard, rim and net
  shots: (
    <>
      <rect x="4.5" y="3.5" width="15" height="10" rx="1" />
      <rect x="9.5" y="7.5" width="5" height="4" />
      <path d="M7.5 15h9M8.5 15l1.5 5.5M15.5 15L14 20.5M12 15v5.5M10 20.5h4" />
    </>
  ),
  // an open book
  study: (
    <>
      <path d="M12 6.5c-2-1.4-4.6-2-8-2v13c3.4 0 6 .6 8 2 2-1.4 4.6-2 8-2v-13c-3.4 0-6 .6-8 2z" />
      <path d="M12 6.5v13" />
    </>
  ),
  // a basketball
  play: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5v17M6 6c2.2 2 2.2 10 0 12M18 6c-2.2 2-2.2 10 0 12" />
    </>
  ),
  // a lab flask
  lab: (
    <>
      <path d="M9.5 3.5h5M10.5 3.5v6L5 18.5a1.4 1.4 0 0 0 1.2 2h11.6a1.4 1.4 0 0 0 1.2-2L13.5 9.5v-6" />
      <path d="M7.6 14.5h8.8" />
    </>
  ),
  // rising bars
  progress: <path d="M5 20.5v-6M12 20.5v-11M19 20.5v-16M3 20.5h18" />,
};

function Icon({ id }: { id: AppStop["id"] }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {icons[id]}
    </svg>
  );
}

function Stops({ path, className, itemClass, onGo }: { path: string; className: string; itemClass: (on: boolean) => string; onGo?: () => void }) {
  const here = stopFor(path);
  return (
    <ul className={className}>
      {APP_STOPS.map((s) => {
        const on = here?.id === s.id;
        return (
          <li key={s.id} className="min-w-0">
            <Link href={s.href} aria-current={on ? "page" : undefined} onClick={onGo} className={itemClass(on)}>
              <Icon id={s.id} />
              <span>{s.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  // The way back to the business website. On the app's own address "/" is the app, so the link
  // has to name the website's address in full. On a preview link "/" is the website.
  const [siteHref, setSiteHref] = useState("/");
  useEffect(() => {
    const { hostname, protocol, port } = window.location;
    if (hostKind(hostname) !== "app") return;
    const id = window.setTimeout(() => setSiteHref(`${protocol}//${SITE_HOST}${port ? `:${port}` : ""}/`), 0);
    return () => window.clearTimeout(id);
  }, []);
  const menuBtn = useRef<HTMLButtonElement>(null);

  // the menu closes on Escape and gives focus back to the button that opened it
  useEffect(() => {
    if (!open) return;
    sheet.current?.querySelector<HTMLElement>("a")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      menuBtn.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const tab = (on: boolean) =>
    `flex h-full min-h-[3.5rem] flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors duration-150 ${on ? "text-btc-orange" : "text-btc-white/75 hover:text-btc-white"}`;
  const railItem = (on: boolean) =>
    `flex min-h-[4rem] flex-col items-center justify-center gap-1 border-l-2 text-xs font-semibold transition-colors duration-150 ${on ? "border-btc-orange bg-btc-orange/10 text-btc-orange" : "border-transparent text-btc-white/75 hover:bg-white/5 hover:text-btc-white"}`;
  const sheetItem = (on: boolean) =>
    `flex min-h-[3.25rem] items-center gap-3 border px-4 text-base font-semibold transition-colors duration-150 ${on ? "border-btc-orange text-btc-orange" : "border-white/15 text-btc-white hover:border-btc-orange"}`;

  return (
    <div className="app-shell">
      <a href="#app-main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[70] focus:bg-btc-orange focus:px-3 focus:py-2 focus:font-semibold focus:text-btc-black">
        Skip to the training
      </a>
      <header className="app-top sticky top-0 z-50 border-b border-white/10 bg-btc-black/95 backdrop-blur">
        <div className="mx-auto flex h-12 max-w-6xl items-center justify-between gap-3 px-3 sm:px-5 lg:max-w-none lg:pl-[5.75rem] lg:pr-6">
          <Link href="/playbook" className="flex min-h-[2.75rem] items-center gap-2.5" aria-label={`${APP_NAME}, Today's training`}>
            <Image src="/logo.png" alt="" width={140} height={56} priority className="h-auto w-[4.25rem]" />
            <span className="display text-2xl leading-none text-btc-orange">IQ</span>
          </Link>
          <div className="flex items-center gap-1 sm:gap-2">
            <PlayerChip />
            <a href={siteHref} className="app-site-link inline-flex min-h-[2.75rem] items-center px-2 text-sm font-semibold text-btc-white/75 transition-colors duration-150 hover:text-btc-orange">
              BTC Ballers site
            </a>
            <button
              ref={menuBtn}
              type="button"
              onClick={() => setOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={open}
              className="app-menu-btn min-h-[2.75rem] items-center gap-2 border border-white/25 px-3 text-sm font-semibold transition-colors duration-150 hover:border-btc-orange hover:text-btc-orange"
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
              Menu
            </button>
          </div>
        </div>
      </header>

      {/* laptop: a rail down the left side */}
      <nav aria-label="Training" className="app-rail">
        <Stops path={path} className="flex flex-col" itemClass={railItem} />
      </nav>

      <div id="app-main" className="app-main">
        <main className="min-h-screen">
          {children}
        </main>
        <footer className="mx-auto mt-16 max-w-6xl border-t border-white/5 px-5 py-6 text-center text-sm leading-relaxed text-btc-white/60">
          {APP_NAME}. Your progress is saved on this device only.{" "}
          <Link href="/install" className="underline underline-offset-4 hover:text-btc-orange">
            Install the app
          </Link>
          {" · "}
          <a href={siteHref} className="underline underline-offset-4 hover:text-btc-orange">
            Back to the BTC Ballers website
          </a>
          {" · "}
          <ShareApp />
        </footer>
      </div>

      {/* phone and tablet: a bar at the bottom, above the quote bar */}
      <nav aria-label="Training" className="app-dock">
        <Stops path={path} className="mx-auto grid h-full max-w-lg grid-cols-6" itemClass={tab} />
      </nav>

      {open ? (
        <div className="fixed inset-0 z-[60] flex items-start justify-end bg-black/70" onClick={() => setOpen(false)}>
          <div ref={sheet} role="dialog" aria-modal="true" aria-label="Training menu" className="quiz-in m-2 w-full max-w-xs border border-white/15 bg-btc-black p-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3 pb-2">
              <span className="label text-btc-orange">Go to</span>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  menuBtn.current?.focus();
                }}
                className="min-h-[2.75rem] px-3 text-sm font-semibold text-btc-white/75 hover:text-btc-orange"
              >
                Close
              </button>
            </div>
            <nav aria-label="Training menu">
              <Stops path={path} className="grid gap-2" itemClass={sheetItem} onGo={() => setOpen(false)} />
            </nav>
            <p className="mt-3 text-sm text-btc-white/60">Leaving a game ends it. Your answers so far are kept.</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
