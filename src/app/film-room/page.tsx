import Link from "next/link";
import FilmRoomShelf from "@/components/FilmRoomShelf";
import { filmShelf } from "@/lib/filmRoom";

export const metadata = {
  title: "Film Room · BTC Ballers IQ",
  description: "Read animated basketball plays as the passer, cutter, screener or defender.",
};

export default function FilmRoom() {
  return (
    <div className="mx-auto max-w-6xl px-5 pb-20 pt-6 md:pt-8">
      <Link href="/play" className="label inline-flex min-h-11 items-center text-btc-orange hover:underline"><span aria-hidden="true" className="mr-2">←</span>Back to Play</Link>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="label text-btc-orange">Film Room</div>
          <h1 className="display mt-2 text-5xl md:text-7xl">Make the read.</h1>
          <p className="mt-3 text-base leading-relaxed text-btc-white/80">Pick a play, pick a player, and make that player&apos;s reads.</p>
        </div>
        <Link href="/iq?room=film" className="inline-flex min-h-[2.75rem] items-center border border-white/30 px-4 font-semibold transition-colors duration-150 hover:border-btc-orange hover:text-btc-orange">Start the classic Film Room game <span aria-hidden="true" className="ml-1">→</span></Link>
      </header>
      <FilmRoomShelf plays={filmShelf} />
    </div>
  );
}
