"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@/lib/decisions";

type ReportState = { report: Session | null; remember: (report: Session | null) => void };
const Report = createContext<ReportState | null>(null);

export function ThreeOnThreeReportProvider({ children }: { children: ReactNode }) {
  const [report, remember] = useState<Session | null>(null);
  return <Report.Provider value={{ report, remember }}>{children}</Report.Provider>;
}

export const useThreeOnThreeReport = () => useContext(Report);
export const fromThreeOnThreeReport = (href: string) => `${href}?from=3v3-report`;

export function BackToThreeOnThreeReport() {
  const from = useSearchParams().get("from");
  const state = useThreeOnThreeReport();
  const returning = from === "3v3-report" && !!state?.report;
  useEffect(() => {
    if (returning) window.scrollTo({ top: 0, behavior: "instant" });
  }, [returning]);
  if (!returning) return null;

  return (
    <Link href="/lab/3v3#report" className="sticky top-[calc(3.0625rem_+_env(safe-area-inset-top,0px)_+_.4rem)] z-10 mb-3 inline-flex min-h-11 items-center gap-2 rounded-md border border-btc-orange/60 bg-[#18140f] px-3 text-sm font-bold text-[#ffbf79] hover:border-btc-orange hover:bg-[#302114]">
      <span aria-hidden="true">←</span> Back to 3v3 report
    </Link>
  );
}
