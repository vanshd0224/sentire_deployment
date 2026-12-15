/**
 * Work that can wait, done one piece at a time in the pauses: never while the
 * page is being scrolled, and never two heavy things in the same frame.
 */
let lastScroll = -1000;
const jobs: (() => void)[] = [];
let pumping = false;

if (typeof window !== "undefined") {
  window.addEventListener("scroll", () => (lastScroll = performance.now()), { passive: true });
}

export const scrollingNow = () => performance.now() - lastScroll < 160;

const idle = (cb: () => void) =>
  window.requestIdleCallback ? window.requestIdleCallback(cb, { timeout: 2500 }) : window.setTimeout(cb, 80);

function pump() {
  if (!jobs.length) return void (pumping = false);
  if (scrollingNow()) return void window.setTimeout(pump, 200);
  idle(() => {
    if (!scrollingNow()) {
      try {
        jobs.shift()?.();
      } catch {
        /* a warm-up that fails just means the work happens later */
      }
    }
    pump();
  });
}

export function whenQuiet(...work: (() => void)[]) {
  jobs.push(...work);
  if (pumping || !jobs.length) return;
  pumping = true;
  pump();
}
