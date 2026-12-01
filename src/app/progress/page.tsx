import MakesChart from "@/components/MakesChart";
import MyBadges from "@/components/MyBadges";
import MyCard from "@/components/MyCard";
import ProgressBoard, { type Canon } from "@/components/ProgressBoard";
import { conceptFor } from "@/lib/concepts";
import { termHref } from "@/lib/playbookLinks";
import { plays } from "@/lib/plays";
import { coverages } from "@/lib/pnrLab";
import { allTerms } from "@/lib/quiz";

const title = "My Progress - BTC Ballers IQ";
const description = "What you have learned, what you are forgetting and what to train today. Saved on your device only.";

export const metadata = { title, description, robots: { index: false } };

// Every name the games save a read under, pointed at one concept, so "Ball screen" from a play
// and "Ball Screen" from the IQ Game count as the same thing.
const names = [...new Set([...allTerms.map((t) => t.term), ...plays.flatMap((p) => p.actions), ...coverages.map((c) => c.concept), "Ball screen"])];
const canon: Canon = Object.fromEntries(
  names.map((n) => {
    const c = conceptFor(n) ?? conceptFor(n.replace(/ (screen|cut)$/i, ""));
    return [n, c ? { name: c.name, href: c.studyTerm ? termHref(c.id) : undefined } : { name: n }];
  }),
);

export default function Page() {
  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-6 md:pt-8">
      {/* who this is, and the work they have put in, before the detail */}
      <div className="mb-4 grid gap-3 md:grid-cols-2">
        <MyCard />
        <MakesChart />
      </div>
      <ProgressBoard canon={canon}>
        <MyBadges />
      </ProgressBoard>
    </div>
  );
}
