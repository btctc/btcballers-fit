// Slide something into view, and make sure it got there.
//
// A smooth scroll is dropped by the browser if the page changes height while it is moving, or if
// another scroll or a touch lands before it is done. That left the court stuck part way down the
// screen (CI run 110 on main, 2026-12-01). So this checks once, a moment after the scroll should
// have arrived, and puts the thing where it belongs. If the athlete scrolls by hand first, it
// leaves the page alone.
//
// get: finds the thing each time, because it may have been redrawn. timer: a ref the caller
// keeps, so a newer scroll cancels the check from an older one and so it can be cleared on leave.
export function scrollIntoPlace(get: () => Element | null | undefined, block: ScrollLogicalPosition, timer: { current: number }) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  get()?.scrollIntoView({ behavior: still ? "instant" : "smooth", block });
  window.clearTimeout(timer.current);
  if (still) return;
  const leave = () => window.clearTimeout(timer.current);
  window.addEventListener("wheel", leave, { once: true, passive: true });
  window.addEventListener("touchmove", leave, { once: true, passive: true });
  timer.current = window.setTimeout(() => {
    window.removeEventListener("wheel", leave);
    window.removeEventListener("touchmove", leave);
    get()?.scrollIntoView({ behavior: "instant", block });
  }, 900);
}
