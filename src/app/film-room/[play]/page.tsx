import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DecisionDrill from "@/components/DecisionDrill";
import { filmShelf } from "@/lib/filmRoom";

export const dynamicParams = false;
export const generateStaticParams = () => filmShelf.map(({ id }) => ({ play: id }));
export async function generateMetadata({ params }: { params: Promise<{ play: string }> }): Promise<Metadata> {
  const { play } = await params;
  const entry = filmShelf.find(({ id }) => id === play);
  return { title: entry ? `${entry.name} · Film Room` : "Film Room", robots: { index: false } };
}
export default async function FilmPlay({ params }: { params: Promise<{ play: string }> }) {
  const { play } = await params;
  if (!filmShelf.some(({ id }) => id === play)) notFound();
  return (
    <div className="mx-auto max-w-6xl px-3 pb-24 pt-2 sm:px-5 md:pt-7">
      <DecisionDrill drillId={play} back={{ href: "/film-room", label: "Back to Film Room" }} />
    </div>
  );
}
