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
      <p className="mt-1 text-sm text-btc-white/70">Earned by makes, terms that stuck and right decisions. Nothing here is given for just opening the app.</p>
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
