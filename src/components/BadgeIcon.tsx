import { useId } from "react";
import type { Family, Icon, Tier } from "@/lib/achievements";
import { contrast } from "@/lib/colors";

// The BTC Ballers IQ badge renderer. One component draws every badge from five separate parts:
//   family  the outside shape (medal, shield, hex, diamond, medallion, crest)
//   icon    the picture in the middle
//   tier    the metal, and how much detail the badge carries (bronze to diamond)
//   state   locked, progress, earned or featured
//   share   how far along, 0 to 1, drawn on the edge while it is in progress
// Coach T, 2026-12-01: an earned badge has to look earned. It gets a solid metal picture with a
// shadow under it, a shine across the top and a glow in its metal. `mark` makes it the athlete's
// own: the face glows in their jersey color and their number is stamped on a plate at the bottom.
// A locked badge gets none of that.
// STATUS: concept artwork for Coach T's review (2026-11-30). Not final production art.
// These are our own drawings. No league, team or brand artwork.
export type BadgeState = "locked" | "progress" | "earned" | "featured";

const METAL: Record<Tier, { hi: string; mid: string; lo: string; ink: string }> = {
  1: { hi: "#E9A46A", mid: "#B8692A", lo: "#5E3310", ink: "#F6C99A" },
  2: { hi: "#F4F6F8", mid: "#AEB7C0", lo: "#57616B", ink: "#EEF1F4" },
  3: { hi: "#FFE38A", mid: "#E0A100", lo: "#7A5600", ink: "#FFE08A" },
  4: { hi: "#FFFFFF", mid: "#CFE0E6", lo: "#6F8791", ink: "#F2FAFC" },
  5: { hi: "#F0FCFF", mid: "#8FE3FF", lo: "#1D7FA8", ink: "#DDF7FF" },
};
const ORANGE = "#F7931A";

// a many-pointed seal for the honor medallion
const seal = (points: number, out: number, inn: number) =>
  `M${Array.from({ length: points * 2 }, (_, i) => {
    const r = i % 2 ? inn : out;
    const a = (Math.PI * i) / points - Math.PI / 2;
    return `${(60 + Math.cos(a) * r).toFixed(1)} ${(60 + Math.sin(a) * r).toFixed(1)}`;
  }).join("L")}Z`;

// Every shape is drawn on the same 120 by 120 board, centered on 60,60.
export const SHAPES: Record<Family, string> = {
  medal: "M60 6a54 54 0 1 1 0 108a54 54 0 1 1 0-108z",
  shield: "M60 5L108 19V58C108 87 88 105 60 116C32 105 12 87 12 58V19Z",
  hex: "M60 4L108.5 32V88L60 116L11.5 88V32Z",
  diamond: "M60 3L108 48L114 60L108 72L60 117L12 72L6 60L12 48Z",
  medallion: seal(16, 56, 50),
  crest: "M60 12L74 5L88 12H106V56C106 87 87 105 60 117C33 105 14 87 14 56V12H32L46 5Z",
};
// where the four studs sit on each shape's band
const STUDS: Record<Family, [number, number][]> = {
  medal: [[24, 24], [96, 24], [24, 96], [96, 96]],
  medallion: [[60, 10], [110, 60], [60, 110], [10, 60]],
  shield: [[60, 11], [103, 40], [17, 40], [60, 109]],
  hex: [[60, 10], [103, 60], [17, 60], [60, 110]],
  diamond: [[60, 11], [105, 60], [15, 60], [60, 109]],
  crest: [[60, 13], [101, 36], [19, 36], [60, 110]],
};
const scaled = (k: number) => `translate(60 60) scale(${k}) translate(-60 -60)`;

function Glyph({ icon, label, weight, paint = "currentColor" }: { icon: Icon; label: string; weight: number; paint?: string }) {
  const s = { fill: "none", stroke: paint, strokeWidth: weight, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (icon) {
    case "ball":
      return (
        <g {...s}>
          <circle cx="50" cy="50" r="20" />
          <path d="M30 50h40M50 30v40M36 36c8 8 8 20 0 28M64 36c-8 8-8 20 0 28" />
        </g>
      );
    case "flame":
      return <path {...s} d="M50 26c4 10 16 14 16 28a16 16 0 0 1-32 0c0-6 3-10 6-13 1 6 4 8 6 8 2-8 0-14 4-23z" />;
    case "calendar":
      return (
        <g {...s}>
          <rect x="30" y="34" width="40" height="36" rx="3" />
          <path d="M30 44h40M39 28v10M61 28v10" />
          <text x="50" y="64" textAnchor="middle" fontSize="15" fontWeight="800" fill={paint} stroke="none">{label || "10"}</text>
        </g>
      );
    case "stack":
      return (
        <text x="50" y="58" textAnchor="middle" fontSize={label.length > 3 ? 19 : 24} fontWeight="800" fill={paint}>
          {label}
        </text>
      );
    case "line": // the free-throw line and circle
      return (
        <g {...s}>
          <path d="M34 70V46h32v24M34 46a16 16 0 0 1 32 0" />
          <circle cx="50" cy="60" r="3" fill={paint} />
        </g>
      );
    case "elbow": // a pull-up from the elbow
      return (
        <g {...s}>
          <path d="M36 72V50h28v22" />
          <circle cx="36" cy="50" r="4" fill={paint} />
          <path d="M36 44c4-14 18-18 26-12M58 28l5 4-5 4" />
        </g>
      );
    case "rim":
      return (
        <g {...s}>
          <path d="M32 30h36M38 30v8M62 30v8" />
          <ellipse cx="50" cy="42" rx="14" ry="4" />
          <path d="M38 44l5 26M62 44l-5 26M46 46l2 24M54 46l-2 24M41 58h18" />
        </g>
      );
    case "arc": // the three-point line
      return (
        <g {...s}>
          <path d="M28 70V56a22 22 0 0 1 44 0v14" />
          <circle cx="50" cy="68" r="3" />
          <text x="50" y="58" textAnchor="middle" fontSize="16" fontWeight="800" fill={paint} stroke="none">3</text>
        </g>
      );
    case "book":
      return <path {...s} d="M50 36c-6-4-14-4-20-2v32c6-2 14-2 20 2 6-4 14-4 20-2V34c-6-2-14-2-20 2zM50 36v32" />;
    case "playbook": // a clipboard with a play on it
      return (
        <g {...s}>
          <rect x="32" y="30" width="36" height="42" rx="3" />
          <path d="M44 28h12v6H44zM40 46l5 5M45 46l-5 5M60 62a4 4 0 1 1-8 0 4 4 0 0 1 8 0M46 52c4 2 8 4 8 8" />
        </g>
      );
    case "lock": // it stuck
      return (
        <g {...s}>
          <rect x="35" y="46" width="30" height="24" rx="3" />
          <path d="M41 46v-6a9 9 0 0 1 18 0v6M50 55v6" />
        </g>
      );
    case "jersey":
      return <path {...s} d="M40 28c2 6 18 6 20 0l10 6-5 10-5-3v31H40V41l-5 3-5-10z" />;
    case "ladder":
      return <path {...s} d="M40 26v48M60 26v48M40 36h20M40 48h20M40 60h20" />;
    case "star":
      return <path {...s} fill={paint} d="M50 27l6.5 14 15 1.8-11 10.4 3 15L50 60.6 36.5 68.2l3-15-11-10.4 15-1.8z" />;
    case "film":
      return (
        <g {...s}>
          <rect x="28" y="36" width="44" height="30" rx="3" />
          <path d="M45 44v14l12-7z" fill={paint} />
        </g>
      );
    case "eye":
      return (
        <g {...s}>
          <path d="M26 50c8-12 16-16 24-16s16 4 24 16c-8 12-16 16-24 16s-16-4-24-16z" />
          <circle cx="50" cy="50" r="7" fill={paint} />
        </g>
      );
    case "shield":
      return <path {...s} d="M50 26l20 7v14c0 13-8 21-20 27-12-6-20-14-20-27V33zM41 50l7 7 12-13" />;
    case "floater": // a high, soft shot over the big
      return (
        <g {...s}>
          <path d="M30 68c4-30 28-38 38-14" strokeDasharray="1 7" />
          <circle cx="49" cy="33" r="5" fill={paint} />
          <ellipse cx="68" cy="60" rx="9" ry="3" />
          <path d="M61 62l3 9M75 62l-3 9" />
        </g>
      );
    case "midrange": // the lane, the elbows and the spot between them
      return (
        <g {...s}>
          <path d="M36 72V46h28v26M36 46a14 14 0 0 1 28 0" />
          <circle cx="36" cy="46" r="3.5" fill={paint} />
          <circle cx="64" cy="46" r="3.5" fill={paint} />
        </g>
      );
    case "general": // a court with a play drawn on it
      return (
        <g {...s}>
          <rect x="28" y="30" width="44" height="40" rx="2" />
          <path d="M36 58l6 6M42 58l-6 6M46 56c7-2 11-6 13-12M59 44l-6 1M59 44l1 6" />
          <circle cx="63" cy="38" r="3" />
        </g>
      );
    case "defense":
      return <path {...s} d="M50 27l19 6v14c0 12-7 20-19 26-12-6-19-14-19-26V33zM40 45h20M43 54h14" />;
    case "vision": // an eye, and the passing lanes it sees
      return (
        <g {...s}>
          <path d="M27 44c8-11 15-14 23-14s15 3 23 14c-8 11-15 14-23 14s-15-3-23-14z" />
          <circle cx="50" cy="44" r="6" fill={paint} />
          <path d="M50 64v9M40 63l-6 8M60 63l6 8" />
        </g>
      );
    case "react": // one read, two answers
      return <path {...s} d="M50 73V56M50 56c0-11-14-8-14-22M50 56c0-11 14-8 14-22M31 38l5-6 6 5M69 38l-5-6-6 5" />;
    case "separation": // a hard step one way, then space the other way
      return (
        <g {...s}>
          <path d="M32 70l13-13-8-9 19-17M56 31h-9M56 31v9" />
          <circle cx="66" cy="62" r="5" />
        </g>
      );
    case "standard": // the same work, every time
      return <path {...s} d="M33 71V47M44 71V47M56 71V47M67 71V47M28 40h44" />;
    case "journey": // steps up, and a flag at the top
      return <path {...s} d="M27 71h12V61h12V51h12V41h10M73 41V27l-9 4 9 4" />;
    case "complete": // every part of the game, one whole
      return (
        <g {...s}>
          <circle cx="50" cy="50" r="21" />
          <path d="M50 29v42M29 50h42" />
          <circle cx="40" cy="40" r="2.5" fill={paint} />
          <circle cx="60" cy="40" r="2.5" fill={paint} />
          <circle cx="40" cy="60" r="2.5" fill={paint} />
          <circle cx="60" cy="60" r="2.5" fill={paint} />
        </g>
      );
    case "workout": // a clipboard with the makes checked off
      return (
        <g {...s}>
          <rect x="31" y="30" width="38" height="42" rx="3" />
          <path d="M43 28h14v6H43zM38 46l4 4 6-7M38 60l4 4 6-7M54 47h9M54 61h9" />
        </g>
      );
    case "crown":
      return <path {...s} d="M33 64l-5-24 13 10 9-17 9 17 13-10-5 24zM35 71h30" />;
  }
}

export default function BadgeIcon({
  family,
  icon,
  tier,
  state,
  share = 0,
  label = "",
  banner = "",
  simple = false,
  mark,
  className = "",
}: {
  family: Family;
  icon: Icon;
  tier: Tier;
  state: BadgeState;
  share?: number;
  label?: string;
  banner?: string; // a ribbon across the bottom, for signature badges only
  simple?: boolean; // the small version: the shape, the metal and the picture, nothing else
  mark?: { number: string; color: string }; // the athlete's jersey number and color, on an earned badge
  className?: string;
}) {
  const m = METAL[tier];
  const d = SHAPES[family];
  const on = state === "earned" || state === "featured";
  const done = Math.max(0, Math.min(1, share)) * 100;
  // Codex review, 2026-11-30: every badge on the page gets its own gradient and clip ids
  const id = `bdg${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const line = on ? m.hi : "rgb(255 255 255 / 0.22)";
  const mine = on && !simple && mark ? mark : null;
  const plate = mine && /^\d{1,3}$/.test(mine.number) ? mine.number : "";
  const plateW = 20 + plate.length * 7;
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true" style={on ? { filter: `drop-shadow(0 0 ${simple ? 2 : 5}px ${m.mid}99)`, overflow: "visible" } : undefined} data-mine={mine ? "yes" : undefined}>
      <defs>
        <linearGradient id={`${id}-ink`} gradientUnits="userSpaceOnUse" x1="0" y1="24" x2="0" y2="78">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.45" stopColor={m.hi} />
          <stop offset="1" stopColor={m.mid} />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="0.5" cy="0.45" r="0.6">
          <stop offset="0" stopColor={mine ? mine.color : m.mid} stopOpacity={mine ? 0.6 : 0.38} />
          <stop offset="1" stopColor={mine ? mine.color : m.lo} stopOpacity="0.05" />
        </radialGradient>
        <linearGradient id={`${id}-shine`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.5" />
          <stop offset="0.45" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={m.hi} />
          <stop offset="0.5" stopColor={m.mid} />
          <stop offset="1" stopColor={m.lo} />
        </linearGradient>
        <linearGradient id={`${id}-face`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1C1C1C" />
          <stop offset="1" stopColor="#060606" />
        </linearGradient>
      </defs>
      {/* the band: metal when earned, dark when not */}
      <path d={d} fill={on ? `url(#${id})` : "#1A1A1A"} stroke={on ? m.lo : "rgb(255 255 255 / 0.18)"} strokeWidth="1.5" strokeLinejoin="round" />
      {state === "progress" ? <path d={d} fill="none" stroke={m.mid} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" pathLength={100} strokeDasharray={`${done} 100`} transform={scaled(0.955)} /> : null}
      {/* the black face, where the picture sits */}
      <path d={d} fill={`url(#${id}-face)`} stroke={line} strokeOpacity={on ? 0.7 : 1} strokeWidth="1" strokeLinejoin="round" transform={scaled(0.84)} />
      {/* earned: the face lights up, in the athlete's jersey color when we know it */}
      {on ? <path d={d} fill={`url(#${id}-glow)`} transform={scaled(0.84)} /> : null}
      {simple ? null : (
        <>
          {/* silver and up: an engraved inner line */}
          {tier >= 2 ? <path d={d} fill="none" stroke={line} strokeOpacity="0.45" strokeWidth="0.8" strokeLinejoin="round" transform={scaled(0.76)} /> : null}
          {/* gold and up: engraved ticks around the band */}
          {tier >= 3 ? <path d={d} fill="none" stroke={on ? m.lo : "rgb(255 255 255 / 0.2)"} strokeWidth="3" strokeDasharray="1 4" transform={scaled(0.92)} /> : null}
          {/* platinum and up: four studs on the band */}
          {tier >= 4
            ? STUDS[family].map(([sx, sy]) =>
                tier === 5 ? (
                  <path key={`${sx}-${sy}`} d={`M${sx} ${sy - 4.2}l3 4.2-3 4.2-3-4.2z`} fill={on ? "#FFFFFF" : "#555"} stroke={on ? m.lo : "none"} strokeWidth="0.6" />
                ) : (
                  <circle key={`${sx}-${sy}`} cx={sx} cy={sy} r="2.3" fill={on ? m.hi : "#555"} stroke={on ? m.lo : "none"} strokeWidth="0.6" />
                ),
              )
            : null}
          {/* diamond: cut facets across the face */}
          {tier === 5 && on ? (
            <g transform={scaled(0.84)} opacity="0.1" style={{ mixBlendMode: "screen" }}>
              <clipPath id={`${id}-clip-${family}`}>
                <path d={d} />
              </clipPath>
              <g clipPath={`url(#${id}-clip-${family})`} fill="#FFFFFF">
                <path d="M0 0L60 60L0 120Z" />
                <path d="M120 0L60 60L88 0Z" />
              </g>
            </g>
          ) : null}
        </>
      )}
      {/* featured: the BTC orange keyline */}
      {state === "featured" ? <path d={d} fill="none" stroke={ORANGE} strokeWidth="2.5" strokeLinejoin="round" transform={scaled(1.03)} /> : null}
      {/* earned: a shine across the top of the metal */}
      {on ? <path d={d} fill={`url(#${id}-shine)`} style={{ mixBlendMode: "screen" }} /> : null}
      {on ? (
        <>
          {/* the picture is solid metal with a shadow under it */}
          <g transform="translate(11 11.6)" opacity="0.7">
            <Glyph icon={icon} label={label} weight={simple ? 5.8 : 4.6} paint="#000000" />
          </g>
          <g transform="translate(10 10)">
            <Glyph icon={icon} label={label} weight={simple ? 5.5 : 4.4} paint={`url(#${id}-ink)`} />
          </g>
        </>
      ) : (
        <g transform="translate(10 10)" style={{ color: state === "progress" ? "rgb(255 255 255 / 0.55)" : "rgb(255 255 255 / 0.3)" }}>
          <Glyph icon={icon} label={label} weight={simple ? 5.5 : 3.6} />
        </g>
      )}
      {/* the athlete's number, stamped on */}
      {plate && !banner ? (
        <g data-testid="badge-number">
          <rect x={60 - plateW / 2} y="95" width={plateW} height="17" rx="3" fill={mine!.color} stroke="#0A0A0A" strokeWidth="1.5" />
          <text x="60" y="107.6" textAnchor="middle" fontSize="12" fontWeight="800" fill={contrast("#0A0A0A", mine!.color) >= contrast("#FFFFFF", mine!.color) ? "#0A0A0A" : "#FFFFFF"}>
            {plate}
          </text>
        </g>
      ) : null}
      {banner && !simple ? (
        <g>
          <path d="M14 84h92l-7 9 7 9H14l7-9z" fill={on ? ORANGE : "#333"} stroke="#0A0A0A" strokeWidth="1" />
          <text x="60" y="96.2" textAnchor="middle" fontSize="8" fontWeight="800" letterSpacing="0.6" fill="#0A0A0A">
            {banner}
          </text>
        </g>
      ) : null}
    </svg>
  );
}
