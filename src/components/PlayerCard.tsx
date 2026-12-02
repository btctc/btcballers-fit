/* eslint-disable @next/next/no-img-element -- the logo is a small picture kept on the device, not a file the site serves */
import Avatar from "@/components/Avatar";
import BadgeIcon from "@/components/BadgeIcon";
import { FAMILY_OF, type Achievement } from "@/lib/achievements";
import { DEFAULT_LOOK, type Profile } from "@/lib/device";

// The athlete's player card: their avatar, nickname, number, colors, title and logo.
// Coach T, 2026-11-30: the card is white. `compact` is the smaller card that stays on screen
// while the athlete is designing their player.
// `featured` is the up to three earned badges the athlete picked to show.
export default function PlayerCard({ me, title, badges, of, logo, featured = [], compact = false }: { me: Profile; title: string; badges: number; of: number; logo: string; featured?: Achievement[]; compact?: boolean }) {
  const look = me.look ?? DEFAULT_LOOK;
  return (
    <div className="relative overflow-hidden border-2 bg-white text-btc-black shadow-lg shadow-black/40" style={{ borderColor: look.c1 }} data-testid="player-card">
      <div className={compact ? "h-2" : "h-3"} style={{ background: `linear-gradient(90deg, ${look.c1} 0 70%, ${look.c2} 70% 100%)` }} aria-hidden="true" />
      <div className={`flex items-end gap-3 px-3 sm:gap-6 sm:px-6 ${compact ? "pt-1" : "pt-3"}`}>
        <Avatar look={look} number={me.number} className={compact ? "h-28 w-24 shrink-0 sm:h-36 sm:w-32" : `${logo ? "h-32 w-28" : "h-40 w-36"} shrink-0 sm:h-52 sm:w-48`} />
        <div className={`min-w-0 flex-1 ${compact ? "pb-2" : "pb-4"}`}>
          <div className="label text-btc-black/70">{title}</div>
          <div className={`display mt-1 break-words leading-none ${compact ? "text-3xl" : `${logo ? "text-3xl" : "text-4xl"} sm:text-6xl`}`}>{me.name}</div>
          <div className={`mono text-btc-black/75 ${compact ? "mt-1 text-lg" : "mt-2 text-2xl"}`}>{me.number ? `#${me.number}` : "No number yet"}</div>
          {compact ? null : (
            <div className="mt-2 text-sm text-btc-black/75">
              <span className="mono text-base font-bold">{badges}</span> of {of} badges
            </div>
          )}
          {featured.length ? (
            <ul className={`flex gap-1.5 ${compact ? "mt-1" : "mt-2"}`} aria-label="Featured badges" data-testid="card-badges">
              {featured.slice(0, 3).map((a) => (
                <li key={a.id} title={a.name}>
                  <BadgeIcon family={FAMILY_OF[a.group]} icon={a.icon} rank={a.rank} ranks={a.ranks} bars={a.bars} level={a.level} levels={a.levels} tier={a.tier} state="featured" label={a.icon === "stack" ? `${a.target / 1000}K` : a.icon === "calendar" ? String(a.target) : ""} simple={compact} mark={{ number: me.number, color: look.c1 }} className={compact ? "h-8 w-8 sm:h-10 sm:w-10" : "h-11 w-11 sm:h-14 sm:w-14"} />
                  <span className="sr-only">{a.name}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {/* Coach T, 2026-11-30: the logo fills the space under the second color of the top band:
            almost that wide, and a little shorter than the card. It is always shown whole. */}
        {logo ? (
          <div className="relative w-[24%] shrink-0 self-stretch sm:w-[27%]">
            <img src={logo} alt="Team logo" className="absolute inset-x-0 top-2 h-[calc(100%-1rem)] w-full object-contain" />
          </div>
        ) : null}
      </div>
    </div>
  );
}
