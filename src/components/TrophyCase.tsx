import type { Achievement, Group } from "@/lib/achievements";

const GROUPS: Group[] = ["Shooting", "Knowledge", "Reads"];
const n = (x: number) => x.toLocaleString("en-US");

// Every badge, earned or not, with how to earn it and how far along the athlete is.
export default function TrophyCase({ list }: { list: Achievement[] }) {
  return (
    <section className="mt-6" aria-labelledby="badges">
      <h2 id="badges" className="display text-3xl">
        Badges
      </h2>
      <div className="mt-2 border border-white/15 bg-btc-black p-4">
        <h3 className="text-lg font-semibold">What is a badge?</h3>
        <p className="mt-1 text-base leading-relaxed text-btc-white/85">A badge is an award for real work. You earn one when you reach a number, like 500 free throws made or 25 terms learned.</p>
        <h3 className="mt-3 text-lg font-semibold">How they work</h3>
        <ul className="mt-1 space-y-1.5 text-base leading-relaxed text-btc-white/85">
          <li>
            <span className="font-semibold text-btc-orange">Shooting</span> badges come from the makes you log in Shots.
          </li>
          <li>
            <span className="font-semibold text-btc-orange">Knowledge</span> badges come from terms you get right in the IQ Game.
          </li>
          <li>
            <span className="font-semibold text-btc-orange">Reads</span> badges come from right decisions in the Film Room, the Lab and 5 on 5.
          </li>
          <li>Each badge shows what to do and how far along you are. It turns on by itself when you get there.</li>
          <li>Badges come from your real record. Fix a wrong number and the badge can go back.</li>
          <li>Nothing is given for just opening the app. You earn every one.</li>
        </ul>
      </div>
      {GROUPS.map((g) => (
        <div key={g} className="mt-4">
          <h3 className="label text-btc-orange">{g}</h3>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {list
              .filter((a) => a.group === g)
              .map((a) => (
                <li key={a.id} className={`border p-3 ${a.earned ? "border-btc-orange bg-btc-orange/10" : "border-white/15 bg-btc-black"}`} data-earned={a.earned ? "yes" : "no"}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className={`text-lg font-semibold ${a.earned ? "text-btc-white" : "text-btc-white/80"}`}>{a.name}</span>
                    <span className={`label ${a.earned ? "text-btc-orange" : "text-btc-white/55"}`}>{a.earned ? "Earned" : `${n(a.have)} / ${n(a.target)}`}</span>
                  </div>
                  <p className="mt-0.5 text-sm text-btc-white/70">{a.how}</p>
                  {a.earned ? null : (
                    <div className="mt-2 h-1.5 bg-white/10" aria-hidden="true">
                      <div className="h-full bg-btc-orange" style={{ width: `${(a.have / a.target) * 100}%` }} />
                    </div>
                  )}
                </li>
              ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
