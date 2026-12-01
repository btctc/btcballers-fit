import type { Group, Icon, Tier } from "@/lib/achievements";

// A badge is an insignia, like a patch an athlete earns, not a sticker.
// Coach T, 2026-11-30: each family has its own shape, so you can tell them apart at a glance.
//   Shooting: a round medal. Knowledge: a shield. Reads: a hexagon.
// The metal is the tier: bronze, silver, gold, diamond. The edge fills as the athlete gets
// closer, and the whole badge turns to metal when it is earned.
// These are our own drawings. No league, team or brand artwork.
const METAL: Record<Tier, { hi: string; rim: string; lo: string; face: string; ink: string }> = {
  1: { hi: "#F0B27A", rim: "#CD7F32", lo: "#7A4517", face: "#2E1B0A", ink: "#FFD9A8" },
  2: { hi: "#FFFFFF", rim: "#C9D1D9", lo: "#6E7A86", face: "#1F262D", ink: "#F4F7FA" },
  3: { hi: "#FFE58A", rim: "#F5B301", lo: "#8A6100", face: "#2E2200", ink: "#FFE9A6" },
  4: { hi: "#E3F8FF", rim: "#7FDBFF", lo: "#1B6E94", face: "#06202E", ink: "#E3F8FF" },
};
// the outside edge and the inside line of each family's shape
const SHAPES: Record<Group, { out: string; inn: string }> = {
  Shooting: { out: "M50 5a45 45 0 1 1 0 90a45 45 0 1 1 0-90z", inn: "M50 13a37 37 0 1 1 0 74a37 37 0 1 1 0-74z" },
  Knowledge: { out: "M50 4L90 16V50C90 73 73 88 50 97C27 88 10 73 10 50V16z", inn: "M50 12L83 22V50C83 68 69 81 50 89C31 81 17 68 17 50V22z" },
  Reads: { out: "M50 4L90 27V73L50 96L10 73V27z", inn: "M50 12L83 31V69L50 88L17 69V31z" },
};

function Glyph({ icon, label }: { icon: Icon; label: string }) {
  const s = { fill: "none", stroke: "currentColor", strokeWidth: 4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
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
          <text x="50" y="64" textAnchor="middle" fontSize="15" fontWeight="800" fill="currentColor" stroke="none">10</text>
        </g>
      );
    case "stack":
      return (
        <text x="50" y="58" textAnchor="middle" fontSize={label.length > 3 ? 19 : 24} fontWeight="800" fill="currentColor">
          {label}
        </text>
      );
    case "line": // the free-throw line and circle
      return (
        <g {...s}>
          <path d="M34 70V46h32v24M34 46a16 16 0 0 1 32 0" />
          <circle cx="50" cy="60" r="3" fill="currentColor" />
        </g>
      );
    case "elbow": // a pull-up from the elbow
      return (
        <g {...s}>
          <path d="M36 72V50h28v22" />
          <circle cx="36" cy="50" r="4" fill="currentColor" />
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
          <text x="50" y="58" textAnchor="middle" fontSize="16" fontWeight="800" fill="currentColor" stroke="none">3</text>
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
      return <path {...s} fill="currentColor" d="M50 27l6.5 14 15 1.8-11 10.4 3 15L50 60.6 36.5 68.2l3-15-11-10.4 15-1.8z" />;
    case "film":
      return (
        <g {...s}>
          <rect x="28" y="36" width="44" height="30" rx="3" />
          <path d="M45 44v14l12-7z" fill="currentColor" />
        </g>
      );
    case "eye":
      return (
        <g {...s}>
          <path d="M26 50c8-12 16-16 24-16s16 4 24 16c-8 12-16 16-24 16s-16-4-24-16z" />
          <circle cx="50" cy="50" r="7" fill="currentColor" />
        </g>
      );
    case "shield":
      return <path {...s} d="M50 26l20 7v14c0 13-8 21-20 27-12-6-20-14-20-27V33zM41 50l7 7 12-13" />;
  }
}

export default function BadgeIcon({ icon, tier, group, earned, share, label = "", className = "" }: { icon: Icon; tier: Tier; group: Group; earned: boolean; share: number; label?: string; className?: string }) {
  const m = METAL[tier];
  const s = SHAPES[group];
  const done = Math.max(0, Math.min(1, share)) * 100;
  const metal = `badge-metal-${tier}`;
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={metal} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={m.hi} />
          <stop offset="0.45" stopColor={m.rim} />
          <stop offset="1" stopColor={m.lo} />
        </linearGradient>
      </defs>
      {earned ? (
        <>
          <path d={s.out} fill={`url(#${metal})`} />
          <path d={s.inn} fill={m.face} stroke={m.hi} strokeOpacity="0.55" strokeWidth="1" />
        </>
      ) : (
        <>
          {/* not earned yet: a dark blank, with the edge lit as far as the athlete has come */}
          <path d={s.out} fill="#161616" stroke="rgb(255 255 255 / 0.16)" strokeWidth="4" strokeLinejoin="round" />
          <path d={s.out} fill="none" stroke={m.rim} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" pathLength={100} strokeDasharray={`${done} 100`} />
          <path d={s.inn} fill="none" stroke="rgb(255 255 255 / 0.1)" strokeWidth="1" />
        </>
      )}
      <g style={{ color: earned ? m.ink : "rgb(255 255 255 / 0.38)" }}>
        <Glyph icon={icon} label={label} />
      </g>
    </svg>
  );
}
