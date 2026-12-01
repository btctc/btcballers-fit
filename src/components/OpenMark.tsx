import type { Point } from "@/lib/courtMath";

// What was open at a freeze: a green ring where the ball ends up in the best answer, and a dotted
// line from where that player stood when the play froze. Coach T approved the word "Open" on
// 2026-12-01. The spots always come from an answer that is already written, never from new movement.
export default function OpenMark({ from, to }: { from: Point; to: Point }) {
  const far = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const word = far > 60 ? -33 : 44; // close to the player, the word goes under the ring so it stays off the names
  return (
    <g>
      {far > 30 ? <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke="#34D399" strokeWidth="3" strokeDasharray="4 8" strokeLinecap="round" opacity="0.8" /> : null}
      <circle className="court-zone" cx={to[0]} cy={to[1]} r="25" fill="rgba(52,211,153,0.16)" stroke="#34D399" strokeWidth="3.5" />
      <text x={to[0]} y={to[1] + word} textAnchor="middle" fontSize="15" fontWeight="800" fill="#34D399" stroke="#0D1016" strokeWidth="5" strokeLinejoin="round" paintOrder="stroke">
        Open
      </text>
    </g>
  );
}
