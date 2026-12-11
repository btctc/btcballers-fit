import { useEffect } from "react";
import { SHOT_MS } from "@/components/CourtStage";

// The made shot for a court that runs its own clock (the Chalkboard and the Pick and Roll Lab).
// While `active`, `u` runs 0 to 1 and the court is repainted each frame. The court's own paint
// calls paintShot with u.current. With motion turned off, the ball is shown in the rim at once.
export function useMadeShot(active: boolean, u: { current: number }, repaint: () => void) {
  useEffect(() => {
    if (!active) {
      // The shot is over (the athlete looked back at the freeze, or ran the play again): put the
      // ball back in a player's hands. Only when a shot was showing, so nothing else is repainted.
      if (u.current > 0) {
        u.current = 0;
        repaint();
      }
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      u.current = 1;
      repaint();
      return;
    }
    let first: number | undefined;
    let frame = 0;
    const tick = (now: number) => {
      first ??= now;
      u.current = Math.min(1, (now - first) / SHOT_MS);
      repaint();
      if (u.current < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, u, repaint]);
}
