import Link from "next/link";
import FilmRoomShelf from "@/components/FilmRoomShelf";
import PlayDiagram from "@/components/PlayDiagram";
import { filmPlayHref, filmShelf } from "@/lib/filmRoom";

export const metadata = {
  title: "Film Room · BTC Ballers IQ",
  description: "Read animated basketball plays as the passer, cutter, screener or defender.",
};

const iverson = filmShelf.find((play) => play.id === "iverson-curl")!;

export default function FilmRoom() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-4 sm:px-6 sm:pt-8">
      <Link href="/play" className="inline-flex min-h-11 items-center text-sm font-semibold text-[#ffbf79] hover:underline">← Back to Play</Link>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="display text-5xl sm:text-6xl">Film Room</h1>
          <p className="mt-2 text-btc-white/75">{filmShelf.length} plays. Watch the action, read the floor, make the next decision.</p>
        </div>
        <Link href="/iq?room=film" className="inline-flex min-h-11 items-center rounded-md border border-white/25 px-3 text-sm font-semibold hover:border-btc-orange">Start the classic Film Room game</Link>
      </header>
      <section className="grid gap-4 overflow-hidden rounded-2xl border border-[#3c352b] bg-gradient-to-br from-[#251f1a] to-[#151922] p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] md:items-center md:p-6" aria-labelledby="featured-play">
        <div>
          <p className="text-sm font-bold text-[#ffbf79]">Featured play</p>
          <h2 id="featured-play" className="display mt-1 text-4xl">{iverson.name}</h2>
          <p className="mt-2 text-sm text-btc-white/80">Play any of the ten assignments. Read the trail, switch, top-lock and handoff counters.</p>
          <Link href={filmPlayHref(iverson.id)} className="mt-4 inline-flex min-h-11 items-center rounded-md bg-btc-orange px-4 font-bold text-btc-black hover:bg-[#ffb461]">Open Iverson Curl <span className="ml-2" aria-hidden="true">→</span></Link>
        </div>
        <div className="hidden overflow-hidden rounded-lg min-[620px]:block">
          <PlayDiagram playId="iverson-curl" />
        </div>
      </section>
      <FilmRoomShelf plays={filmShelf} />
    </div>
  );
}
