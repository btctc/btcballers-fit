import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { filmPlayHref } from "@/lib/appRoutes";
import DecisionDrill from "@/components/DecisionDrill";
import { drillFor, playDrills } from "@/lib/decisionLibrary";

// One page per play, all made from the same drill and the same decision data.
export const dynamicParams = false;
export const generateStaticParams = () => playDrills.filter((d) => d.possessions.length).map((d) => ({ play: d.id }));
export async function generateMetadata({ params }: { params: Promise<{ play: string }> }): Promise<Metadata> {
  const drill = drillFor((await params).play);
  return { title: drill ? `${drill.name} role practice` : "Role practice", robots: { index: false } };
}

export default async function Page({ params }: { params: Promise<{ play: string }> }) {
  const { play } = await params;
  if (play === "iverson-curl") redirect(filmPlayHref(play));
  const drill = drillFor(play);
  if (!drill || !drill.possessions.length) notFound();
  return (
    <div className="mx-auto max-w-6xl px-3 pb-24 pt-2 sm:px-5 md:pt-7">
      <DecisionDrill drillId={drill.id} />
    </div>
  );
}
