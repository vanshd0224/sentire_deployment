import { whenQuiet } from "./quiet";

/**
 * Endless CSS animations (floating bottles, marquees, pulses) keep costing
 * battery and frames after their section has scrolled away. One observer
 * pauses everything in a section while it is off screen and lets it go on
 * just before it comes back. It pauses the animations themselves: switching a
 * class on the section made the browser re-style everything inside it, right
 * in the middle of a scroll.
 */
function rest(el: Element, off: boolean) {
  for (const a of el.getAnimations?.({ subtree: true }) ?? []) {
    if (!(a instanceof CSSAnimation) || a.effect?.getTiming().iterations !== Infinity) continue;
    if (off && a.playState === "running") a.pause();
    else if (!off && a.playState === "paused") a.play();
  }
}

export function restOffscreen(root: HTMLElement): () => void {
  if (typeof IntersectionObserver === "undefined" || typeof CSSAnimation === "undefined") return () => {};
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => rest(e.target, !e.isIntersecting)),
    { rootMargin: "150px 0px" },
  );
  const watch = () => [...root.children].forEach((el) => el instanceof HTMLElement && io.observe(el));
  watch();
  const mo = new MutationObserver(watch); // sections that load later
  mo.observe(root, { childList: true });
  // Sections further down are skipped by the browser until they come near
  // (content-visibility). Asking for a size inside one lays it out now, in a
  // pause, so that meeting it mid-scroll costs next to nothing.
  const warm = window.setTimeout(() => {
    const skipped = [...root.querySelectorAll<HTMLElement>(".cv-section, .ob-stage")];
    whenQuiet(...skipped.map((el) => () => void el.firstElementChild?.getBoundingClientRect()));
  }, 1200);
  return () => {
    clearTimeout(warm);
    io.disconnect();
    mo.disconnect();
  };
}
