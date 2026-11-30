"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { stops } from "@/lib/playbookRoutes";

// Phone only: a bar above the quote ticker so each part of the Playbook is one tap away.
// It lights up the part you are in.
export default function PlaybookDock() {
  const path = usePathname();
  return (
    <nav aria-label="Playbook sections" className="playbook-dock lg:hidden">
      <ul className="mx-auto grid h-full max-w-md grid-cols-4">
        {stops.map((s) => {
          const on = path === s.href || path.startsWith(`${s.href}/`);
          return (
            <li key={s.href} className="h-full">
              <Link
                href={s.href}
                aria-current={on ? "page" : undefined}
                className={`flex h-full flex-col items-center justify-center gap-1 text-[0.8rem] font-semibold transition ${on ? "text-btc-orange" : "text-btc-white/75"}`}
              >
                <span className={`h-1 w-6 rounded-full transition ${on ? "bg-btc-orange" : "bg-transparent"}`} aria-hidden="true" />
                {s.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
