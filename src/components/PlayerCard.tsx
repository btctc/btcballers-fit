/* eslint-disable @next/next/no-img-element -- the logo is a small picture kept on the device, not a file the site serves */
import Avatar from "@/components/Avatar";
import { DEFAULT_LOOK, type Profile } from "@/lib/device";

// The athlete's player card: their avatar, nickname, number, colors, title and logo.
export default function PlayerCard({ me, title, badges, of, logo }: { me: Profile; title: string; badges: number; of: number; logo: string }) {
  const look = me.look ?? DEFAULT_LOOK;
  return (
    <div className="relative overflow-hidden border-2 bg-btc-black" style={{ borderColor: look.c1 }} data-testid="player-card">
      <div className="h-3" style={{ background: `linear-gradient(90deg, ${look.c1} 0 70%, ${look.c2} 70% 100%)` }} aria-hidden="true" />
      <div className="flex items-end gap-4 px-4 pt-3 sm:gap-6 sm:px-6">
        <Avatar look={look} number={me.number} className="h-40 w-36 shrink-0 sm:h-52 sm:w-48" />
        <div className="min-w-0 flex-1 pb-4">
          <div className="label text-btc-orange">{title}</div>
          <div className="display mt-1 break-words text-4xl leading-none sm:text-6xl">{me.name}</div>
          <div className="mono mt-2 text-2xl text-btc-white/85">{me.number ? `#${me.number}` : "No number yet"}</div>
          <div className="mt-2 text-sm text-btc-white/75">
            <span className="mono text-base text-btc-orange">{badges}</span> of {of} badges
          </div>
        </div>
        {logo ? <img src={logo} alt="Team logo" className="absolute right-3 top-6 h-14 w-14 object-contain sm:h-20 sm:w-20" /> : null}
      </div>
    </div>
  );
}
