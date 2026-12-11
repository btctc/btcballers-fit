import type { ReactNode } from "react";
import { at, type Point, type Stop } from "@/lib/courtMath";

// The court, the players and the ball. PlayDiagram and ReadCourt both draw on this
// and move the pieces by writing to the refs, so React never re-renders mid-animation.

export type StageActor = { id: string; team: "offense" | "defense"; path: Stop[] };
// A highlighted area of the floor: a circle (cx, cy, r) or a rectangle (x, y, w, h).
export type Zone = { cx: number; cy: number; r: number } | { x: number; y: number; w: number; h: number };
export type StagePlay = {
  actors: StageActor[];
  zones?: Zone[];
  ball: { until: number; actor: string; flight?: number }[];
  screens?: { t: number; actor: string }[];
  inbounder?: string;
  beatMs?: readonly number[];
  pass?: number; // share of the play a pass takes to travel, when it is not the default
};

export type StageRefs = {
  svg: SVGSVGElement | null;
  nodes: Record<string, SVGGElement | null>;
  trails: Record<string, SVGPolylineElement | null>;
  rings: (SVGCircleElement | null)[];
  ball: SVGGElement | null;
  made: SVGCircleElement | null;
};
// The same number keeps its color on every court. Player labels and solid trails
// identify the offense alongside the color. Choice and feedback accents are separate.
export const ROUTE_COLORS: Record<string, string> = { "1": "#F4942A", "2": "#F472B6", "3": "#A78BFA", "4": "#FDE047", "5": "#2DD4BF" };
const movesIn = (a: StageActor) => a.path.some((s) => s[0] !== a.path[0][0] || s[1] !== a.path[0][1]);
const routeColor = (a: StageActor) => a.team === "offense" ? ROUTE_COLORS[a.id] ?? "#F4942A" : undefined;

export const makeStageRefs = (): StageRefs => ({ svg: null, nodes: {}, trails: {}, rings: [], ball: null, made: null });

const SAMPLES = 72;
const PASS = 0.11; // share of the play a pass takes to travel
export const BALL_OFFSET: Point = [11, 10];

export type Routes = Record<string, Point[]>;
export const sampleRoutes = (actors: StageActor[]): Routes =>
  Object.fromEntries(actors.map((a) => [a.id, Array.from({ length: SAMPLES + 1 }, (_, i) => at(a.path, i / SAMPLES))]));

const fmt = (p: Point) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;

// Where the ball is at time t: with whoever has it, or in the air between them on a pass.
export function ballAt(play: StagePlay, t: number): Point {
  const path = (id: string) => play.actors.find((a) => a.id === id)!.path;
  const seq = play.ball;
  let n = seq.findIndex((s) => t <= s.until);
  if (n < 0) n = seq.length - 1;
  let b = at(path(seq[n].actor), t);
  if (n > 0) {
    const u = (t - seq[n - 1].until) / (seq[n].flight ?? play.pass ?? PASS);
    if (u < 1) {
      const from = at(path(seq[n - 1].actor), t);
      b = [from[0] + (b[0] - from[0]) * u, from[1] + (b[1] - from[1]) * u];
    }
  }
  return b;
}

// A made shot (Coach T, 2026-12-10: a right read on offense ends with the ball going in).
// u runs 0 to 1: the ball leaves the shooter, grows as it rises, drops through the rim, and the
// rim lights up. The court is seen from above, so the size of the ball is what shows the arc.
export const RIM: Point = [250, 413];
export const SHOT_MS = 1350;
const GATHER = 0.16; // the shooter has the ball for a beat before the release, so a catch and a shot are two things
const FLIGHT = 0.76; // by here the ball is through the rim
// against: the athlete is on defense and the offense scored. The rim lights white, not green.
export const MADE_FOR = "#6EE7B7";
export const MADE_AGAINST = "#FFFFFF";
export function paintShot(refs: StageRefs, from: Point, u: number, against = false) {
  const start: Point = [from[0] + BALL_OFFSET[0], from[1] + BALL_OFFSET[1]];
  const f = Math.min(1, Math.max(0, u - GATHER) / (FLIGHT - GATHER));
  const ease = f * f * (3 - 2 * f);
  const size = f < 1 ? 1 + 0.55 * Math.sin(Math.PI * f) : 0.72;
  refs.ball?.setAttribute("transform", `translate(${(start[0] + (RIM[0] - start[0]) * ease).toFixed(1)},${(start[1] + (RIM[1] - start[1]) * ease).toFixed(1)}) scale(${size.toFixed(2)})`);
  const g = (u - FLIGHT) / (1 - FLIGHT); // the rim lights up once the ball is through
  if (!refs.made) return;
  refs.made.setAttribute("stroke", against ? MADE_AGAINST : MADE_FOR);
  refs.made.setAttribute("data-shooter-scored", against ? "against" : "for");
  if (g <= 0) return refs.made.setAttribute("opacity", "0");
  const k = Math.min(1, g);
  refs.made.setAttribute("r", (10 + 16 * k).toFixed(1));
  refs.made.setAttribute("opacity", (u >= 1 ? 0.55 : 0.95 - 0.4 * k).toFixed(2));
}

// Draw the play at time t (0 to 1).
export function paintPlay(play: StagePlay, refs: StageRefs, routes: Routes, t: number) {
  const paths: Record<string, Stop[]> = {};
  for (const a of play.actors) {
    paths[a.id] = a.path;
    const p = at(a.path, t);
    refs.nodes[a.id]?.setAttribute("transform", `translate(${fmt(p)})`);
    const pts = routes[a.id].slice(0, Math.floor(t * SAMPLES) + 1);
    pts.push(p);
    refs.trails[a.id]?.setAttribute("points", pts.map(fmt).join(" "));
  }

  const b = ballAt(play, t);
  refs.ball?.setAttribute("transform", `translate(${(b[0] + BALL_OFFSET[0]).toFixed(1)},${(b[1] + BALL_OFFSET[1]).toFixed(1)})`);
  refs.made?.setAttribute("opacity", "0");

  // screen contact: a quick ring where the screen is set
  (play.screens ?? []).forEach((s, i) => {
    const ring = refs.rings[i];
    if (!ring) return;
    const u = (t - s.t) / 0.16;
    if (u < 0 || u > 1 || t >= 1) {
      ring.setAttribute("opacity", "0");
      return;
    }
    const p = at(paths[s.actor], t);
    ring.setAttribute("cx", p[0].toFixed(1));
    ring.setAttribute("cy", p[1].toFixed(1));
    ring.setAttribute("r", (15 + 15 * u).toFixed(1));
    ring.setAttribute("opacity", (0.9 * (1 - u)).toFixed(2));
  });
}

const LINE = "rgba(255,255,255,0.3)";

export type LabelSide = "left" | "right" | "top" | "bottom";

type Props = {
  play: StagePlay;
  refs: StageRefs;
  label: string;
  names?: Record<string, string>; // a name shown next to a player
  you?: string; // the player the viewer is deciding for
  labelSide?: Record<string, LabelSide>; // where a player's name sits
  under?: ReactNode; // drawn below the players
  over?: ReactNode; // drawn above the players
  faces?: Record<string, ReactNode>; // a player drawn as something other than the numbered circle, by id
};

export default function CourtStage({ play, refs, label, names = {}, you, labelSide = {}, under, over, faces = {} }: Props) {
  const spots = play.actors.flatMap((actor) => actor.path);
  const left = Math.min(-16, ...spots.map(([x]) => x - 30));
  const top = Math.min(96, ...spots.map(([, y]) => y - 30));
  const right = Math.max(516, ...spots.map(([x]) => x + 30));
  const bottom = Math.max(480, ...spots.map(([, y]) => y + 32));
  const width = right - left;
  const height = bottom - top;
  return (
    <svg
      ref={(el) => {
        refs.svg = el;
      }}
      viewBox={`${left} ${top} ${width} ${height}`}
      role="img"
      aria-label={label}
      className="block h-auto w-full"
    >
      {/* floor */}
      <rect x={left} y={top} width={width} height={height} fill="#0D1016" />
      <rect x="0" y="96" width="500" height="366" fill="#141922" />
      <rect x="170" y="272" width="160" height="190" fill="rgba(244,148,42,0.12)" />

      {/* lines */}
      <g fill="none" stroke={LINE} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M0,96 L0,462 L500,462 L500,96" />
        <rect x="170" y="272" width="160" height="190" />
        <path d="M30,462 L30,322 A237.5,237.5 0 0 1 470,322 L470,462" />
        <path d="M190,272 A60,60 0 0 1 310,272" />
        <path d="M190,272 A60,60 0 0 0 310,272" strokeDasharray="7 9" opacity="0.6" />
        <path d="M210,413 A40,40 0 0 1 290,413" strokeWidth="2" />
        <path d="M170,392 h-9 M330,392 h9 M170,362 h-9 M330,362 h9 M170,332 h-9 M330,332 h9" strokeWidth="2" />
      </g>
      <line x1="220" y1="424" x2="280" y2="424" stroke="rgba(255,255,255,0.55)" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="250" y1="424" x2="250" y2="421" stroke="#F4942A" strokeWidth="3" />
      <circle cx="250" cy="413" r="8" fill="none" stroke="#F4942A" strokeWidth="3" />

      {/* highlighted floor spots */}
      {(play.zones ?? []).map((z, i) =>
        "r" in z ? (
          <circle key={i} className="court-zone" cx={z.cx} cy={z.cy} r={z.r} fill="rgba(244,148,42,0.35)" stroke="#F4942A" strokeWidth="3" />
        ) : (
          <rect key={i} className="court-zone" x={z.x} y={z.y} width={z.w} height={z.h} fill="rgba(244,148,42,0.22)" stroke="#F4942A" strokeWidth="3" />
        )
      )}

      {/* routes */}
      {play.actors.map((a) => (
        <polyline
          key={a.id}
          ref={(el) => {
            refs.trails[a.id] = el;
          }}
          fill="none"
          strokeWidth={a.team === "offense" ? 3.5 : 3}
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke={routeColor(a) ?? "rgba(255,255,255,0.28)"}
          strokeOpacity={a.team === "offense" ? 0.95 : undefined}
          visibility={movesIn(a) ? undefined : "hidden"}
          data-route={a.team === "offense" ? a.id : undefined}
          strokeDasharray={a.team === "offense" ? undefined : "1 8"}
        />
      ))}

      {under}

      {(play.screens ?? []).map((_, i) => (
        <circle
          key={i}
          ref={(el) => {
            refs.rings[i] = el;
          }}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3"
          opacity="0"
        />
      ))}

      {/* players: defense first so offense draws on top */}
      {[...play.actors]
        .sort((a, b) => (a.team === b.team ? 0 : a.team === "defense" ? -1 : 1))
        .map((a) => {
          const start = a.path[0];
          const color = routeColor(a);
          // Coach T, 2026-12-09: wherever the court would say "You", it shows the athlete's avatar.
          // With the avatar drawn, the label is the player's own name (2, X2), so who they are stays clear.
          const name = a.id === you ? (faces[a.id] ? names[a.id] : "You") : names[a.id];
          const side: LabelSide = labelSide[a.id] ?? (at(a.path, 1)[0] > 330 ? "left" : "right");
          return (
            <g
              key={a.id}
              data-player={a.id}
              ref={(el) => {
                refs.nodes[a.id] = el;
              }}
              transform={`translate(${start[0]},${start[1]})`}
            >
              {a.id === you ? <circle className="read-you" r="21" fill="none" stroke="#FFFFFF" strokeWidth="2" /> : null}
              {names[a.id] ? <circle r="20" fill="none" stroke="#F4942A" strokeWidth="2.5" /> : null}
              {faces[a.id] ? (
                <>
                  {color ? <circle r="23.5" fill="none" stroke={color} strokeWidth="3" data-route-ring={a.id} /> : null}
                  {faces[a.id]}
                </>
              ) : color ? (
                <>
                  <circle r="15" fill={color} stroke="#0A0A0A" strokeWidth="2" data-route-ring={a.id} />
                  <text textAnchor="middle" dy="5.5" fontSize="16" fontWeight="800" fill="#0A0A0A">
                    {a.id}
                  </text>
                </>
              ) : (
                <>
                  <circle r="14" fill="#0D1016" stroke="#C9CED8" strokeWidth="3" />
                  {/* Coach T, 2026-11-29: say who each defender is guarding. X1 guards 1, X5 guards 5. */}
                  {/^x\d$/.test(a.id) ? (
                    <text textAnchor="middle" dy="4.5" fontSize="12.5" fontWeight="800" fill="#FFFFFF" letterSpacing="-0.3">
                      X{a.id.slice(1)}
                    </text>
                  ) : (
                    <path d="M-4.5,-4.5 L4.5,4.5 M4.5,-4.5 L-4.5,4.5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
                  )}
                </>
              )}
              {name ? (
                <text
                  x={side === "left" ? -26 : side === "right" ? 26 : 0}
                  y={side === "top" ? -27 : side === "bottom" ? 38 : 5}
                  textAnchor={side === "left" ? "end" : side === "right" ? "start" : "middle"}
                  fontSize="17"
                  fontWeight="800"
                  fill={a.id === you ? "#FFFFFF" : "#F4942A"}
                  stroke="#0D1016"
                  strokeWidth="5"
                  strokeLinejoin="round"
                  paintOrder="stroke"
                >
                  {name}
                </text>
              ) : null}
            </g>
          );
        })}

      <g
        ref={(el) => {
          refs.ball = el;
        }}
      >
        {/* a pulsing ring, so it is always clear who has the ball */}
        <circle className="ball-pulse" r="12" fill="none" stroke="#FFFFFF" strokeWidth="2.5" />
        <circle r="6.5" fill="#E8762C" stroke="#0A0A0A" strokeWidth="1.5" />
      </g>

      {/* lights up at the rim when a shot goes in */}
      <circle
        ref={(el) => {
          refs.made = el;
        }}
        cx={RIM[0]}
        cy={RIM[1]}
        r="10"
        fill="none"
        stroke={MADE_FOR}
        strokeWidth="3.5"
        opacity="0"
        data-testid="made-shot"
      />

      {over}
    </svg>
  );
}

export function OffenseRouteKey({ actors }: { actors: StageActor[] }) {
  const players = actors.filter((a) => a.team === "offense").sort((a, b) => a.id.localeCompare(b.id));
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-btc-white/75" role="group" aria-label="Offensive player colors">
      <span className="mr-0.5">Offense</span>
      {players.map((a) => (
        <span key={a.id} style={{ backgroundColor: routeColor(a) }} className="inline-flex h-4 min-w-4 items-center justify-center rounded-full px-0.5 font-bold text-[#0A0A0A]">
          {a.id}
        </span>
      ))}
    </span>
  );
}

export function CourtLegend({ actors }: { actors: StageActor[] }) {
  return (
    <figcaption className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-white/10 px-4 py-2 text-xs text-btc-white/60">
      <OffenseRouteKey actors={actors} />
      <span className="flex items-center gap-2">
        <span className="inline-block h-2.5 w-2.5 rounded-full border-2 border-[#C9CED8] bg-[#0D1016]" /> Defense
      </span>
      <span className="flex items-center gap-2">
        <span className="inline-block h-2 w-2 rounded-full bg-[#E8762C]" /> Ball
      </span>
    </figcaption>
  );
}
