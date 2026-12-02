import { nearestVisible, trimOn } from "@/lib/colors";
import { DEFAULT_LOOK, SKINS, type Look } from "@/lib/device";

// The athlete's illustrated player. Drawn here from simple shapes, so it is our own artwork:
// no photo, no real player, no team's mark. Every part is the athlete's choice.
const INK = "#1B1410";

function HairBack({ look }: { look: Look }) {
  const c = look.hairColor;
  switch (look.hair) {
    case "afro":
      return <circle cx="100" cy="70" r="60" fill={c} />;
    case "long":
      return <path d="M48 86 C40 22 160 22 152 86 L160 158 Q100 172 40 158 Z" fill={c} />;
    case "braids":
      return (
        <g fill={c}>
          {[46, 58, 142, 154].map((x) => (
            <rect key={x} x={x - 5} y="70" width="10" height="92" rx="5" />
          ))}
        </g>
      );
    case "ponytail":
      return <path d="M138 50 C176 52 180 104 162 142 C158 118 152 92 134 76 Z" fill={c} />;
    case "bun":
      return <circle cx="100" cy="30" r="18" fill={c} />;
    default:
      return null;
  }
}

function HairFront({ look }: { look: Look }) {
  const c = look.hairColor;
  const cap = <path d="M55 88 C52 50 74 34 100 34 C126 34 148 50 145 88 C138 68 124 60 100 60 C76 60 62 68 55 88 Z" fill={c} />;
  switch (look.hair) {
    case "bald":
      return null;
    case "fade":
      return <path d="M58 80 C58 52 76 38 100 38 C124 38 142 52 142 80 C134 64 122 56 100 56 C78 56 66 64 58 80 Z" fill={c} />;
    case "curls":
      return (
        <g fill={c}>
          {[[62, 68], [72, 50], [88, 40], [106, 38], [122, 44], [134, 56], [140, 72], [82, 56], [100, 52], [118, 58]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="13" />
          ))}
        </g>
      );
    case "locs":
      return (
        <g>
          {cap}
          <g stroke={c} strokeWidth="9" strokeLinecap="round">
            {[[60, 70, 54, 112], [72, 58, 68, 90], [86, 54, 84, 80], [100, 52, 100, 78], [114, 54, 116, 80], [128, 58, 132, 90], [140, 70, 146, 112]].map(([x1, y1, x2, y2]) => (
              <line key={x1} x1={x1} y1={y1} x2={x2} y2={y2} />
            ))}
          </g>
        </g>
      );
    case "braids":
      return (
        <g>
          {cap}
          <g stroke="#000" strokeOpacity="0.28" strokeWidth="2" fill="none">
            {[72, 86, 100, 114, 128].map((x) => (
              <path key={x} d={`M${x} 36 Q${x + (x - 100) * 0.25} 48 ${x + (x - 100) * 0.4} 62`} />
            ))}
          </g>
        </g>
      );
    default:
      return cap; // short, afro, bun, ponytail and long all share the hairline
  }
}

// face: just the head, for small spots like the top bar.
// box: where to draw it when it sits inside another drawing, such as the court.
export default function Avatar({ look, number, className, face = false, box }: { look?: Look; number: string; className?: string; face?: boolean; box?: { x: number; y: number; size: number } }) {
  const picked = look ?? DEFAULT_LOOK;
  const skin = SKINS[picked.skin] ?? SKINS[DEFAULT_LOOK.skin];
  // What is drawn is always visible: the trim and number show on the jersey, and the hair shows
  // against the skin. What the athlete picked and saved is not changed.
  const l = { ...picked, hairColor: nearestVisible(picked.hairColor, skin, 1.6) };
  const trim = trimOn(picked);
  return (
    <svg viewBox={face ? "34 14 132 132" : "0 0 200 220"} className={className} {...(box ? { x: box.x, y: box.y, width: box.size, height: box.size } : {})} role="img" aria-label={`Player avatar${number ? `, number ${number}` : ""}`}>
      <HairBack look={l} />
      {/* jersey */}
      <path d="M22 220 C22 176 50 158 84 152 L116 152 C150 158 178 176 178 220 Z" fill={l.c1} stroke="#0A0A0A" strokeOpacity="0.35" strokeWidth="2" />
      <path d="M40 220 C40 190 46 174 58 164" stroke={trim} strokeWidth="6" fill="none" />
      <path d="M160 220 C160 190 154 174 142 164" stroke={trim} strokeWidth="6" fill="none" />
      {/* neck and collar */}
      <path d="M82 124 L118 124 L120 154 Q100 184 80 154 Z" fill={skin} />
      <path d="M82 138 Q100 150 118 138 L118 124 L82 124 Z" fill="#000" opacity="0.14" />
      <path d="M78 152 Q100 188 122 152" stroke={trim} strokeWidth="7" fill="none" strokeLinecap="round" />
      <text x="100" y="214" textAnchor="middle" fontSize="30" fontWeight="700" fill={trim} style={{ fontFamily: "var(--font-anton), Anton, Impact, sans-serif" }}>
        {number}
      </text>
      {/* head */}
      <ellipse cx="55" cy="96" rx="8" ry="12" fill={skin} />
      <ellipse cx="145" cy="96" rx="8" ry="12" fill={skin} />
      <ellipse cx="100" cy="90" rx="44" ry="52" fill={skin} />
      <HairFront look={l} />
      {l.band ? <path d="M56 76 Q100 60 144 76 L144 88 Q100 72 56 88 Z" fill={l.c1} stroke={trim} strokeWidth="2" /> : null}
      {/* face */}
      <path d="M74 84 Q83 79 92 84" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M108 84 Q117 79 126 84" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="83" cy="96" r="4.5" fill={INK} />
      <circle cx="117" cy="96" r="4.5" fill={INK} />
      <path d="M100 100 q-4 9 1 11" stroke="#000" strokeOpacity="0.3" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M84 118 Q100 132 116 118" stroke={INK} strokeWidth="3.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}
