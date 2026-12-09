"use client";

// The 3v3 Lab now runs on the shared decision drill (Coach T, 2026-12-09): the same six
// possessions, the same 18 role decisions, sides switching every possession, replay that never
// scores twice, and a score that lives in this session only. The data is in src/lib/threeOnThree.ts.
import DecisionDrill from "@/components/DecisionDrill";

export default function ThreeOnThree({ studyLinks }: { studyLinks: Record<string, string> }) {
  return <DecisionDrill drillId="three-on-three" studyLinks={studyLinks} />;
}
