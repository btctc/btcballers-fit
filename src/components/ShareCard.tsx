import Avatar from "@/components/Avatar";
import BadgeIcon from "@/components/BadgeIcon";
import { FAMILY_OF, TIER_NAMES, sayDay, type Achievement } from "@/lib/achievements";
import { nearestVisible } from "@/lib/colors";
import { DEFAULT_LOOK, type Look } from "@/lib/device";

// A picture the athlete can post (Coach T, 2026-12-02: "go", on the review sheets). One SVG,
// drawn on their own device, sized for social media:  post 1080 x 1350, story 1080 x 1920.
// It carries only what is already on the player card: nickname, number, avatar, badges and
// counts, with the BTC Ballers logo on every one.
// It never carries: a real name, a photo, anything from the feelings check-in, or the team logo
// an athlete uploaded (Coach T: we cannot check who owns it or what it shows).
// Everything on it is plain SVG with no outside files but /logo.png, so it can be turned into a
// PNG on the device (see lib/sharePicture.ts).

export type ShareMe = { name: string; number: string; look?: Look };
export type Size = "post" | "story";
const W = 1080;
export const SHARE_H: Record<Size, number> = { post: 1350, story: 1920 };
export const SHARE_W = 1080;
const H = SHARE_H;
const ANTON = "Anton, Impact, sans-serif";
const INTER = "Inter, system-ui, sans-serif";
const MONO = "'JetBrains Mono', ui-monospace, monospace";
const short = (a: Achievement) => (a.icon === "stack" ? `${a.target / 1000}K` : a.icon === "calendar" ? String(a.target) : "");
// Anton is narrow: about 0.46 of its size per capital. Shrink a long line until it fits.
const fit = (text: string, max: number, width: number) => Math.min(max, Math.floor(width / (Math.max(1, text.length) * 0.47)));

function Badge({ a, me, x, y, size }: { a: Achievement; me: ShareMe; x: number; y: number; size: number }) {
  return (
    <svg x={x} y={y} width={size} height={size} viewBox="0 0 120 120">
      <BadgeIcon family={FAMILY_OF[a.group]} icon={a.icon} tier={a.tier} state="earned" label={short(a)} rank={a.rank} ranks={a.ranks} bars={a.bars} level={a.level} levels={a.levels} mark={{ number: me.number, color: (me.look ?? DEFAULT_LOOK).c1 }} />
    </svg>
  );
}

// the frame every share picture has: dark floor, the athlete's two colors, the BTC Ballers logo
function Frame({ size, look, id, children }: { size: Size; look: Look; id: string; children: React.ReactNode }) {
  const h = H[size];
  const top = size === "story" ? 150 : 0; // a story keeps clear of the app's own buttons
  return (
    <svg viewBox={`0 0 ${W} ${h}`} width={W} height={h} xmlns="http://www.w3.org/2000/svg" data-share={size} fontFamily={INTER} role="img" aria-label="The picture you can share">
      <defs>
        <radialGradient id={`${id}-glow`} cx="0.5" cy="0.36" r="0.62">
          <stop offset="0" stopColor={look.c1} stopOpacity="0.3" />
          <stop offset="0.55" stopColor={look.c1} stopOpacity="0.07" />
          <stop offset="1" stopColor={look.c1} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-floor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#15171B" />
          <stop offset="1" stopColor="#060708" />
        </linearGradient>
      </defs>
      <rect width={W} height={h} fill={`url(#${id}-floor)`} />
      <rect width={W} height={h} fill={`url(#${id}-glow)`} />
      {/* court lines, faint: the arc and the lane */}
      <g fill="none" stroke="#FFFFFF" strokeOpacity="0.055" strokeWidth="4">
        <path d={`M70 ${h}V${h - 250}A470 470 0 0 1 1010 ${h - 250}V${h}`} />
        <path d={`M370 ${h}V${h - 420}H710V${h}`} />
        <circle cx="540" cy={h - 420} r="120" />
      </g>
      <rect x="0" y="0" width={W * 0.7} height="18" fill={look.c1} />
      <rect x={W * 0.7} y="0" width={W * 0.3} height="18" fill={look.c2} />
      <rect x={W * 0.7} y="17" width={W * 0.3} height="1" fill="#FFFFFF" fillOpacity="0.25" />
      <rect x="28" y="46" width={W - 56} height={h - 74} fill="none" stroke="#FFFFFF" strokeOpacity="0.12" strokeWidth="2" />
      <image href="/logo.png" x="64" y={78 + top} width="262" height="117" />
      <text x={W - 64} y={128 + top} textAnchor="end" fontFamily={MONO} fontSize="27" fontWeight="700" letterSpacing="4" fill="#FFFFFF">
        BTC BALLERS IQ
      </text>
      <text x={W - 64} y={168 + top} textAnchor="end" fontFamily={MONO} fontSize="25" fill="#9CA3AF">
        btcballers.training
      </text>
      {children}
    </svg>
  );
}

// who it belongs to: face, nickname, number
function Owner({ me, title, y, id }: { me: ShareMe; title: string; y: number; id: string }) {
  const look = me.look ?? DEFAULT_LOOK;
  return (
    <g>
      <clipPath id={`${id}-face`}>
        <circle cx="122" cy={y} r="54" />
      </clipPath>
      <circle cx="122" cy={y} r="58" fill="#FFFFFF" />
      <g clipPath={`url(#${id}-face)`}>
        <Avatar look={look} number="" face box={{ x: 64, y: y - 56, size: 116 }} />
      </g>
      <circle cx="122" cy={y} r="58" fill="none" stroke={look.c1} strokeWidth="7" />
      <text x="206" y={y + 6} fontFamily={ANTON} fontSize={fit(me.name, 62, 420)} fill="#FFFFFF" letterSpacing="1">
        {me.name.toUpperCase()}
      </text>
      <text x="206" y={y + 46} fontFamily={MONO} fontSize="26" fill="#C9CDD3">
        {me.number ? `#${me.number} · ` : ""}
        {title}
      </text>
    </g>
  );
}

// 1. The achievement card: the thing they just earned, drawn big.
export function AchievementShare({ me, title, badge, size = "post", id = "sh" }: { me: ShareMe; title: string; badge: Achievement; size?: Size; id?: string }) {
  const look = me.look ?? DEFAULT_LOOK;
  const own = nearestVisible(look.c1, "#15171B", 4.5);
  const dy = size === "story" ? 300 : 0;
  const level = badge.levels ? `LEVEL ${badge.level} OF ${badge.levels}` : TIER_NAMES[badge.tier].toUpperCase();
  return (
    <Frame size={size} look={look} id={id}>
      <text x={W / 2} y={278 + dy} textAnchor="middle" fontFamily={MONO} fontSize="30" fontWeight="700" letterSpacing="7" fill={own}>
        {badge.levels ? "WORKOUT LEVEL EARNED" : "BADGE EARNED"}
      </text>
      <Badge a={badge} me={me} x={220} y={306 + dy} size={640} />
      <text x={W / 2} y={1058 + dy} textAnchor="middle" fontFamily={ANTON} fontSize={fit(badge.name, 112, 960)} fill="#FFFFFF" letterSpacing="2">
        {badge.name.toUpperCase()}
      </text>
      <text x={W / 2} y={1112 + dy} textAnchor="middle" fontFamily={INTER} fontSize="33" fill="#C9CDD3">
        {badge.how}
      </text>
      <text x={W / 2} y={1160 + dy} textAnchor="middle" fontFamily={MONO} fontSize="25" letterSpacing="3" fill="#9CA3AF">
        {level}
        {badge.earnedOn ? ` · ${sayDay(badge.earnedOn).toUpperCase()}` : ""}
      </text>
      <Owner me={me} title={title} y={size === "story" ? 1590 : 1246} id={id} />
    </Frame>
  );
}

// 2. The player card: who they are, what they have earned, and the badges they chose to show.
export function PlayerShare({ me, title, badges, of, stats, featured, size = "post", id = "sh" }: { me: ShareMe; title: string; badges: number; of: number; stats: { label: string; value: string }[]; featured: Achievement[]; size?: Size; id?: string }) {
  const look = me.look ?? DEFAULT_LOOK;
  const own = nearestVisible(look.c1, "#15171B", 4.5);
  const dy = size === "story" ? 320 : 0;
  const shown = featured.slice(0, 3);
  const bw = 230;
  const gap = 40;
  const bx = (W - (shown.length * bw + (shown.length - 1) * gap)) / 2;
  return (
    <Frame size={size} look={look} id={id}>
      {/* the player, on a panel in their own color */}
      <rect x="64" y={244 + dy} width="430" height="486" fill={look.c1} fillOpacity="0.16" stroke={look.c1} strokeWidth="3" />
      <svg x="64" y={257 + dy} width="430" height="473" viewBox="0 0 200 220">
        <Avatar look={look} number={me.number} />
      </svg>
      <text x="536" y={300 + dy} fontFamily={MONO} fontSize="30" fontWeight="700" letterSpacing="6" fill={own}>
        {title.toUpperCase()}
      </text>
      <text x="532" y={332 + dy + fit(me.name, 170, 480) * 0.92} fontFamily={ANTON} fontSize={fit(me.name, 170, 480)} fill="#FFFFFF" letterSpacing="2">
        {me.name.toUpperCase()}
      </text>
      <text x="536" y={600 + dy} fontFamily={MONO} fontSize="74" fontWeight="700" fill="#FFFFFF">
        {me.number ? `#${me.number}` : ""}
      </text>
      <text x="536" y={680 + dy} fontFamily={INTER} fontSize="36" fill="#C9CDD3">
        <tspan fontFamily={MONO} fontWeight="700" fill="#FFFFFF">
          {badges}
        </tspan>{" "}
        of {of} badges
      </text>
      {/* the counts */}
      {stats.slice(0, 3).map((s, i) => (
        <g key={s.label} transform={`translate(${64 + i * 324} ${770 + dy})`}>
          <rect width="304" height="150" fill="#FFFFFF" fillOpacity="0.05" stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="2" />
          <rect width="304" height="6" fill={look.c1} />
          <text x="152" y="92" textAnchor="middle" fontFamily={ANTON} fontSize="78" fill="#FFFFFF" letterSpacing="1">
            {s.value}
          </text>
          <text x="152" y="130" textAnchor="middle" fontFamily={MONO} fontSize="22" letterSpacing="4" fill="#9CA3AF">
            {s.label.toUpperCase()}
          </text>
        </g>
      ))}
      {/* the badges they chose to show */}
      {shown.map((a, i) => (
        <g key={a.id}>
          <Badge a={a} me={me} x={bx + i * (bw + gap)} y={978 + dy} size={bw} />
          <text x={bx + i * (bw + gap) + bw / 2} y={1246 + dy} textAnchor="middle" fontFamily={MONO} fontSize="21" letterSpacing="1.5" fill="#C9CDD3">
            {a.name.toUpperCase()}
          </text>
        </g>
      ))}
    </Frame>
  );
}
