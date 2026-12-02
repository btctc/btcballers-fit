import { useId } from "react";
import type { Family, Icon, Tier } from "@/lib/achievements";
import { nearestVisible } from "@/lib/colors";

// The BTC Ballers IQ badge renderer. One component draws every badge from five separate parts:
//   family  the outside shape (medal, shield, hex, diamond, medallion, crest)
//   icon    the picture in the middle
//   tier    the metal, and how much detail the badge carries (bronze to diamond)
//   state   locked, progress, earned or featured
//   share   how far along, 0 to 1, drawn on the edge while it is in progress
// Coach T, 2026-12-02 ("much better ... lets go forward", on the review sheets): a badge is struck
// metal with a dark enamel face. One light, from the top left, on every badge. The picture is
// raised out of the face when the badge is earned and cut into it when it is locked. `mark` makes
// an earned badge the athlete's own: one line of enamel in their jersey color, and their number
// on a metal nameplate set into the rim. A locked badge is gunmetal and gets none of that.
// Nothing here blurs or glows, so a page of 49 stays light on a phone.
// These are our own drawings. No league, team or brand artwork.
export type BadgeState = "locked" | "progress" | "earned" | "featured";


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
    // ---- one picture for each shooting workout (2026-12-02) ----
    case "pullup": // Pull-Up 50: the ball, and straight up
      return (
        <g {...s}>
          <circle cx="40" cy="60" r="10" />
          <path d="M31 57c6 3 12 3 18 0M40 50v20" strokeWidth={weight * 0.55} />
          <path d="M64 72V32M54 43l10-11 10 11" />
        </g>
      );
    case "btc150": // BTC Ballers 150: the number, over the line it finishes at
      return (
        <g {...s}>
          <text x="50" y="57" textAnchor="middle" fontSize="23" fontWeight="800" fill={paint} stroke="none">
            150
          </text>
          <path d="M30 66h40" />
        </g>
      );
    case "fivespot": // Five-Spot 50: the arc and its five spots
      return (
        <g {...s}>
          <path d="M26 68a25 25 0 0 1 48 0" />
          {[[26, 68], [33, 49], [50, 41], [67, 49], [74, 68]].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="4.6" fill={paint} stroke="none" />
          ))}
        </g>
      );
    case "gameaction": // Game Action 100: a screen, a cut and a shot
      return (
        <g {...s}>
          <path d="M33 38l8 8M41 38l-8 8" />
          <circle cx="62" cy="64" r="6.5" />
          <path d="M37 54c2 10 8 14 17 12M62 56c2-10 0-17-7-22M49 33l7 0 0 7" />
          <path d="M30 70h14" />
        </g>
      );
    case "unlock": // Earned the Line: the three-point line, and a lock that has come open
      return (
        <g {...s}>
          <path d="M26 72V57a24 24 0 0 1 48 0v15" />
          <rect x="41" y="54" width="18" height="14" rx="2.5" fill={paint} stroke="none" />
          <path d="M45 54v-6a5 5 0 0 1 10-2" />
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

// Tokens. A metal is four tones and the order they band across the rim (its finish).
type Metal = { hi: string; mid: string; lo: string; deep: string; band: [number, "hi" | "mid" | "lo" | "deep"][] };
const METAL: Record<Tier, Metal> = {
  // bronze: brushed copper, one soft roll of light
  1: { hi: "#F3CDA3", mid: "#B8733A", lo: "#6B3A17", deep: "#2E1608", band: [[0, "hi"], [0.32, "mid"], [0.72, "lo"], [1, "mid"]] },
  // silver: polished steel, hard cool reflections
  2: { hi: "#FFFFFF", mid: "#9DAAB7", lo: "#414C58", deep: "#1E242B", band: [[0, "hi"], [0.16, "mid"], [0.4, "lo"], [0.56, "hi"], [0.76, "mid"], [1, "lo"]] },
  // gold: rich, two warm reflections
  3: { hi: "#FFF2BF", mid: "#DBA621", lo: "#7E5500", deep: "#3A2600", band: [[0, "hi"], [0.24, "mid"], [0.5, "lo"], [0.66, "hi"], [0.84, "mid"], [1, "lo"]] },
  // platinum: white metal, bright and even
  4: { hi: "#FFFFFF", mid: "#DDE4E7", lo: "#869399", deep: "#353D41", band: [[0, "hi"], [0.3, "mid"], [0.5, "hi"], [0.72, "mid"], [1, "lo"]] },
  // diamond: an icy white-metal setting. The stones are drawn on top of it.
  5: { hi: "#FFFFFF", mid: "#D3EEF8", lo: "#5D97B2", deep: "#173747", band: [[0, "hi"], [0.3, "mid"], [0.5, "hi"], [0.72, "mid"], [1, "lo"]] },
};
const STEEL: Metal = { hi: "#7B828B", mid: "#4A5058", lo: "#2B2F35", deep: "#141619", band: [[0, "hi"], [0.35, "mid"], [0.75, "lo"], [1, "mid"]] }; // a locked badge: gunmetal
const ENAMEL = { top: "#2E3239", mid: "#15171B", low: "#07080A" };
const STONE = { light: "#FFFFFF", mid: "#A9E6FF", dark: "#3FA9D6" };
const ORANGE = "#F7931A";
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI"];
const FACE = 0.785; // the enamel face, as a share of the whole shape
const RIM = 0.895; // the middle of the metal rim

// a plate with pointed ends
const plateD = (cx: number, cy: number, w: number, h: number) => `M${cx - w / 2 + h / 2} ${cy - h / 2}H${cx + w / 2 - h / 2}L${cx + w / 2} ${cy}L${cx + w / 2 - h / 2} ${cy + h / 2}H${cx - w / 2 + h / 2}L${cx - w / 2} ${cy}Z`;

// One laurel branch up the left side. The right side is the same branch, mirrored.
const LEAVES = Array.from({ length: 8 }, (_, i) => {
  const a = ((122 + i * 11.5) * Math.PI) / 180;
  const [x, y] = [60 + Math.cos(a) * 52, 66 + Math.sin(a) * 52];
  const turn = 122 + i * 11.5 + 90;
  return { x: +x.toFixed(1), y: +y.toFixed(1), turn: +turn.toFixed(1) };
});
const LEAF = "M0 0Q4.2 -3.6 10 0Q4.2 3.6 0 0Z";

// The four shooting workouts. Each has a picture on top and its own number under it.
function Insignia({ icon, paint, weight, flat, logo }: { icon: Icon; paint: string; weight: number; flat: boolean; logo: "color" | "plain" | "none" }) {
  const s = { fill: "none", stroke: paint, strokeWidth: weight * 0.82, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const num = (t: string, fill = paint) => (
    <text x="50" y="74" textAnchor="middle" fontSize="25" fontWeight="900" fontStyle="italic" fill={fill} stroke="none" letterSpacing="-0.5">
      {t}
    </text>
  );
  switch (icon) {
    case "pullup": // side on: the ball leaves the floor and drops into the hoop
      return (
        <g>
          <path {...s} d="M27 49C31 31 45 23 58 30" strokeDasharray="0.1 5" />
          <circle cx="61" cy="32" r="5.6" fill={paint} stroke="none" />
          <path {...s} d="M78 26v14M64 41h14" />
          <path {...s} strokeWidth={weight * 0.5} d="M65.5 42l2 8M76.5 42l-2 8M71 42v8" />
          {num("50")}
        </g>
      );
    case "fivespot": // five spots around the hoop, and nothing joining them
      return (
        <g>
          {[[24.5, 49], [31, 33.5], [50, 26.5], [69, 33.5], [75.5, 49]].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="5.4" fill={paint} stroke="none" />
          ))}
          <path {...s} strokeWidth={weight * 0.7} d="M41 52h18" />
          <ellipse {...s} strokeWidth={weight * 0.7} cx="50" cy="45" rx="6.5" ry="3" />
          {num("50")}
        </g>
      );
    case "gameaction": // Coach T, 2026-12-02: a hundred, written big and underlined twice. Our own drawing.
      return (
        <g transform="rotate(-7 50 52)">
          <text x="50" y="59" textAnchor="middle" fontSize="33" fontWeight="900" fontStyle="italic" fill={paint} stroke="none" letterSpacing="-1.2">
            100
          </text>
          <path {...s} strokeWidth={weight * 1.05} d="M23 68.5C40 65 60 64.5 78 66" />
          <path {...s} strokeWidth={weight * 0.9} d="M31 76.5C44 74 58 73.5 72 74.5" />
        </g>
      );
    case "btc150": // BTC Ballers 150: the BTC Ballers logo, and 150 in orange
      return (
        <g>
          {flat && logo === "color" ? <image href="/logo.png" x="23" y="25" width="54" height="24.1" /> : null}
          {flat && logo === "plain" ? <rect x="23" y="25" width="54" height="24.1" fill={paint} style={{ maskImage: "url(/logo.png)", maskSize: "100% 100%", WebkitMaskImage: "url(/logo.png)", WebkitMaskSize: "100% 100%" } as React.CSSProperties} /> : null}
          {num("150", flat && logo === "color" ? ORANGE : paint)}
        </g>
      );
    default:
      return null;
  }
}
const WORKOUT_ICONS: Icon[] = ["pullup", "btc150", "fivespot", "gameaction"];

// Laurels and crowns are for the hardest badges and nothing else. A diamond badge wears both.
// A platinum badge at the top of its ladder, and a workout at its top level, wear the laurel.
export function honorFor(b: { tier: Tier; icon: Icon; rank?: number; ranks?: number; level?: number; levels?: number }): "laurel" | "crown" | undefined {
  if (WORKOUT_ICONS.includes(b.icon)) return b.levels && b.level === b.levels ? "laurel" : undefined;
  if (b.tier === 5) return "crown";
  return b.tier === 4 && (b.rank ?? 1) === (b.ranks ?? 1) ? "laurel" : undefined;
}

export default function BadgeIcon({
  family,
  icon,
  tier,
  state,
  share = 0,
  label = "",
  simple = false,
  mark,
  rank,
  ranks,
  bars = 0,
  level,
  levels,
  className = "",
}: {
  family: Family;
  icon: Icon;
  tier: Tier;
  state: BadgeState;
  share?: number;
  label?: string;
  simple?: boolean;
  mark?: { number: string; color: string };
  rank?: number; // where the badge sits on its ladder, and how long the ladder is
  ranks?: number;
  bars?: number; // how many badges lower on the same ladder are the same metal: one pip for each
  level?: number; // a workout badge: the level it is at, and how many there are
  levels?: number;
  className?: string;
}) {
  const on = state === "earned" || state === "featured";
  const m = on ? METAL[tier] : STEEL;
  const d = SHAPES[family];
  const done = Math.max(0, Math.min(1, share)) * 100;
  const id = `bn${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const mine = on && !simple && mark ? mark : null;
  const plate = mine && /^\d{1,3}$/.test(mine.number) ? mine.number : "";
  const plateW = 27 + plate.length * 7;
  // the athlete's color, moved only as far as it has to move to be seen on dark enamel (3 to 1, the bar for big bold type)
  const own = mine ? nearestVisible(mine.color, ENAMEL.mid, 3) : "";
  const workout = WORKOUT_ICONS.includes(icon);
  const roman = workout && levels && !simple ? ROMAN[Math.max(0, Math.min(6, level ?? 0))] : "";
  const wreath = on && !simple ? honorFor({ tier, icon, rank, ranks, level, levels }) : undefined;
  const g = (name: string) => `url(#${id}-${name})`;
  const detail = on ? 1 : 0.55;

  const core = (
    <>
      {/* a hard shadow under the badge. No blur. */}
      {on && !simple ? <path d={d} fill="#000" opacity="0.5" transform="translate(0 2.6)" /> : null}
      {/* the rim */}
      <path d={d} fill={g("band")} stroke={m.deep} strokeWidth="1.3" strokeLinejoin="round" />
      {tier === 1 && !simple ? <path d={d} fill={g("brush")} opacity={on ? 0.5 : 0.3} /> : null}
      {simple ? null : (
        <g opacity={detail}>
          {/* silver: one engraved groove */}
          {tier === 2 ? (
            <>
              <path d={d} fill="none" stroke={m.deep} strokeOpacity="0.85" strokeWidth="1.1" strokeLinejoin="round" transform={scaled(RIM)} />
              <path d={d} fill="none" stroke="#FFF" strokeOpacity="0.6" strokeWidth="0.55" strokeLinejoin="round" transform={`translate(0.5 0.6) ${scaled(RIM)}`} />
            </>
          ) : null}
          {/* gold: a beaded edge */}
          {tier === 3 ? (
            <>
              <path d={d} fill="none" stroke={m.deep} strokeOpacity="0.75" strokeWidth="3.6" strokeLinecap="round" strokeDasharray="0.01 5.2" transform={`translate(0.4 0.5) ${scaled(RIM)}`} />
              <path d={d} fill="none" stroke={m.hi} strokeWidth="2.5" strokeLinecap="round" strokeDasharray="0.01 5.2" transform={scaled(RIM)} />
            </>
          ) : null}
          {/* platinum: precision cuts all the way round, and four set studs */}
          {tier === 4 ? (
            <>
              <path d={d} fill="none" stroke={m.deep} strokeOpacity="0.55" strokeWidth="5.4" strokeDasharray="0.8 2.5" transform={scaled(RIM)} />
              {STUDS[family].map(([sx, sy]) => (
                <g key={`${sx}-${sy}`}>
                  <circle cx={sx + 0.4} cy={sy + 0.5} r="3.3" fill={m.deep} />
                  <circle cx={sx} cy={sy} r="2.9" fill={g("band")} stroke={m.deep} strokeWidth="0.5" />
                </g>
              ))}
            </>
          ) : null}
          {/* diamond: cut stones all the way round, in the metal setting */}
          {tier === 5 ? (
            <>
              <path d={d} fill="none" stroke={on ? STONE.mid : m.hi} strokeWidth="6.2" strokeLinejoin="round" transform={scaled(RIM)} />
              <path d={d} fill="none" stroke={on ? STONE.light : m.mid} strokeWidth="6.2" strokeDasharray="3.1 6.2" transform={scaled(RIM)} />
              <path d={d} fill="none" stroke={on ? STONE.dark : m.lo} strokeWidth="6.2" strokeDasharray="3.1 6.2" strokeDashoffset="-6.2" transform={scaled(RIM)} />
              <path d={d} fill="none" stroke={m.deep} strokeWidth="6.2" strokeDasharray="0.5 2.6" strokeOpacity="0.55" transform={scaled(RIM)} />
            </>
          ) : null}
        </g>
      )}
      {/* the edge of the rim catches the light on one side and falls dark on the other */}
      <path d={d} fill="none" stroke={g("lit")} strokeWidth="1.5" strokeLinejoin="round" transform={scaled(0.972)} />
      {/* progress, on the rim */}
      {state === "progress" ? <path d={d} fill="none" stroke={METAL[tier].mid} strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" pathLength={100} strokeDasharray={`${done} 100`} transform={scaled(RIM)} /> : null}
      {/* the enamel face, set down into the metal */}
      <path d={d} fill={g("face")} transform={scaled(FACE)} />
      <path d={d} fill={g("gloss")} transform={scaled(FACE)} />
      <path d={d} fill="none" stroke={g("sunk")} strokeWidth="2.4" strokeLinejoin="round" transform={scaled(FACE + 0.012)} />
      {/* the athlete's color, as one thin line of enamel inlay */}
      {mine ? <path d={d} fill="none" stroke={own} strokeWidth="2" strokeLinejoin="round" transform={scaled(0.7)} /> : null}
      {mine ? <path d={d} fill="none" stroke="#000" strokeOpacity="0.55" strokeWidth="0.7" strokeLinejoin="round" transform={scaled(0.682)} /> : null}
      {state === "featured" ? <path d={d} fill="none" stroke={ORANGE} strokeWidth="2.2" strokeLinejoin="round" transform={scaled(1.03)} /> : null}
      {/* the picture, raised out of the face when earned and cut into it when locked */}
      {(() => {
        const w = simple ? 5.4 : on ? 4.3 : 3.7;
        const fit = workout ? (roman ? "translate(50 53) scale(0.86) translate(-50 -50)" : "translate(50 50) scale(0.9) translate(-50 -50)") : plate ? "translate(50 47.5) scale(0.9) translate(-50 -50)" : undefined;
        const art = (paint: string, flat: boolean) => (
          <g transform={fit}>
            {workout ? <Insignia icon={icon} paint={paint} weight={w} flat={flat} logo={on ? "color" : "plain"} /> : <Glyph icon={icon} label={label} weight={w} paint={paint} />}
          </g>
        );
        return on ? (
          <>
            <g transform="translate(11 11.3)" opacity="0.8">{art("#000", false)}</g>
            {simple ? null : <g transform="translate(9.45 9.35)" opacity="0.55">{art("#FFF", false)}</g>}
            <g transform="translate(10 10)">{art(g("ink"), true)}</g>
          </>
        ) : (
          <>
            <g transform="translate(9.4 9.3)" opacity="0.9">{art("#000", false)}</g>
            <g transform="translate(10.5 10.6)" opacity="0.22">{art("#FFF", false)}</g>
            <g transform="translate(10 10)">{art(state === "progress" ? "#9AA1AA" : "#727982", true)}</g>
          </>
        );
      })()}
      {/* two badges on one ladder in the same metal: the higher one carries a pip for each one under it */}
      {!simple && bars > 0
        ? Array.from({ length: Math.min(3, bars) }, (_, i) => (
            <circle key={i} data-bar="" cx={60 + (i - (Math.min(3, bars) - 1) / 2) * 6.4} cy="28.4" r="1.9" fill={on ? m.hi : "#727982"} stroke={m.deep} strokeWidth="0.6" />
          ))
        : null}
      {/* a workout badge wears its level at the top, I to VI */}
      {roman ? (
        <g data-level={level}>
          <path d={plateD(60, 14.6, 17 + roman.length * 4.6, 13)} fill="#000" opacity="0.55" transform="translate(0 1.2)" />
          <path d={plateD(60, 14.6, 17 + roman.length * 4.6, 13)} fill={g("plate")} stroke={m.deep} strokeWidth="0.9" strokeLinejoin="round" />
          <path d={plateD(60, 14.6, 13.6 + roman.length * 4.6, 9.4)} fill={ENAMEL.low} />
          <text x="60" y="18" textAnchor="middle" fontSize="8.6" fontWeight="900" fill={on ? m.hi : "#8A9099"} letterSpacing="0.6" fontFamily="Georgia, 'Times New Roman', serif">
            {roman}
          </text>
        </g>
      ) : null}
      {/* the athlete's number, on a metal nameplate set into the bottom of the rim */}
      {plate ? (
        <g data-testid="badge-number">
          <path d={plateD(60, 104.5, plateW + 2, 19)} fill="#000" opacity="0.55" transform="translate(0 1.6)" />
          <path d={plateD(60, 104.5, plateW + 2, 19)} fill={g("plate")} stroke={m.deep} strokeWidth="1" strokeLinejoin="round" />
          <path d={plateD(60, 104.5, plateW - 2.6, 14.4)} fill={ENAMEL.low} stroke={m.deep} strokeWidth="0.6" />
          <path d={plateD(60, 104.5, plateW - 2.6, 14.4)} fill="none" stroke={g("sunk")} strokeWidth="0.9" />
          <text x="60" y="109" textAnchor="middle" fontSize="12.4" fontWeight="900" fill={own} letterSpacing="0.3">
            {plate}
          </text>
        </g>
      ) : null}
    </>
  );

  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true" data-mine={mine ? "yes" : undefined} data-honor={wreath}>
      <defs>
        <linearGradient id={`${id}-band`} x1="0.08" y1="0" x2="0.92" y2="1">
          {m.band.map(([at, tone]) => (
            <stop key={at} offset={at} stopColor={m[tone]} />
          ))}
        </linearGradient>
        <linearGradient id={`${id}-plate`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={m.hi} />
          <stop offset="0.42" stopColor={m.mid} />
          <stop offset="0.58" stopColor={m.lo} />
          <stop offset="1" stopColor={m.mid} />
        </linearGradient>
        <linearGradient id={`${id}-lit`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#FFF" stopOpacity={on ? 0.95 : 0.45} />
          <stop offset="0.45" stopColor="#FFF" stopOpacity="0" />
          <stop offset="0.6" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id={`${id}-sunk`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.85" />
          <stop offset="0.5" stopColor="#000" stopOpacity="0.25" />
          <stop offset="1" stopColor="#FFF" stopOpacity={on ? 0.5 : 0.22} />
        </linearGradient>
        <radialGradient id={`${id}-face`} cx="0.34" cy="0.24" r="0.95">
          <stop offset="0" stopColor={on ? ENAMEL.top : "#24272C"} />
          <stop offset="0.5" stopColor={ENAMEL.mid} />
          <stop offset="1" stopColor={ENAMEL.low} />
        </radialGradient>
        <linearGradient id={`${id}-gloss`} gradientUnits="userSpaceOnUse" x1="30" y1="8" x2="62" y2="62">
          <stop offset="0" stopColor="#FFF" stopOpacity={on ? 0.2 : 0.07} />
          <stop offset="1" stopColor="#FFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-ink`} gradientUnits="userSpaceOnUse" x1="30" y1="22" x2="70" y2="80">
          <stop offset="0" stopColor="#FFF" />
          <stop offset="0.3" stopColor={m.hi} />
          <stop offset="0.62" stopColor={m.mid} />
          <stop offset="0.8" stopColor={m.hi} />
          <stop offset="1" stopColor={m.mid} />
        </linearGradient>
        {tier === 1 ? (
          <pattern id={`${id}-brush`} width="2.2" height="2.2" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
            <rect width="2.2" height="0.7" fill={m.deep} />
          </pattern>
        ) : null}
      </defs>
      {wreath ? (
        <>
          {/* the hardest badges: a laurel wraps the badge, and the very top ones are crowned */}
          {[undefined, "translate(120 0) scale(-1 1)"].map((flip) => (
            <g key={flip ?? "l"} transform={flip}>
              <path d="M27 112C12 103 5 84 8 60" fill="none" stroke={m.lo} strokeWidth="1.6" strokeLinecap="round" />
              {LEAVES.map((l, i) => (
                <g key={i} transform={`translate(${l.x} ${l.y}) rotate(${l.turn})`}>
                  <path d={LEAF} fill={m.deep} transform="rotate(-30) translate(0.5 0.7)" />
                  <path d={LEAF} fill={i % 2 ? m.hi : m.mid} stroke={m.lo} strokeWidth="0.45" transform="rotate(-30)" />
                  <path d={LEAF} fill={i % 2 ? m.mid : m.hi} stroke={m.lo} strokeWidth="0.45" transform="rotate(32) scale(0.82)" />
                </g>
              ))}
            </g>
          ))}
          <g transform="translate(60 66) scale(0.84) translate(-60 -66)">{core}</g>
          {wreath === "crown" ? (
            <g>
              <path d="M43 21L39.5 5.5L50 12.5L60 1.5L70 12.5L80.5 5.5L77 21Z" fill="#000" opacity="0.55" transform="translate(0 1.4)" />
              <path d="M43 21L39.5 5.5L50 12.5L60 1.5L70 12.5L80.5 5.5L77 21Z" fill={g("plate")} stroke={m.deep} strokeWidth="1" strokeLinejoin="round" />
              <path d="M44.5 17.4h31" stroke={m.deep} strokeOpacity="0.6" strokeWidth="0.9" />
              {[[39.5, 5.5], [60, 1.9], [80.5, 5.5]].map(([x, y]) => (
                <circle key={x} cx={x} cy={y} r="2.1" fill={tier === 5 ? STONE.mid : m.hi} stroke={m.deep} strokeWidth="0.6" />
              ))}
            </g>
          ) : null}
        </>
      ) : (
        core
      )}
    </svg>
  );
}
