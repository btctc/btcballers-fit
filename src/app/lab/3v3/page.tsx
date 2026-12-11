import ThreeOnThree from "@/components/ThreeOnThree";
import { termHref, termPages } from "@/lib/playbookLinks";
import { scenes } from "@/lib/threeOnThree";

export const metadata = {
  title: "3 on 3 Lab - BTC Ballers IQ",
  description: "Play both sides of six half-court possessions. Read the coverage, pick your move, and see the result.",
  robots: { index: false },
};

const studyLinks = Object.fromEntries(
  scenes.filter(({ conceptId }) => termPages.some((term) => term.id === conceptId))
    .map(({ conceptId }) => [conceptId, termHref(conceptId)]),
);

export default function Page() {
  return (
    <div className="mx-auto max-w-6xl px-3 pb-24 pt-2 sm:px-5 md:pt-7">
      <ThreeOnThree studyLinks={studyLinks} />
    </div>
  );
}
