import { useEffect } from "react";

/**
 * Christmas, all over the site (mounted only in season):
 *  - a light snowfall over every page (under the header and any pop-up),
 *  - on a laptop, a faint trail of gold sparkles behind the pointer,
 *  - "Add to bag" sends a little gift box flying into the bag icon, which
 *    bursts into gold sparkles and gives a jiggle.
 * The app announces an add with a `sentire:added` window event. Nothing here
 * runs for visitors who ask for reduced motion.
 */
export default function ChristmasFx() {
  // ── sparkle trail (mouse only) ──
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(pointer: fine)").matches) return;
    let lastAt = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const now = performance.now();
      if (now - lastAt < 45) return;
      lastAt = now;
      sparkle(e.clientX, e.clientY, 1, 700, 14);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  // ── add to bag: a gift flies into the bag ──
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let px = window.innerWidth / 2, py = window.innerHeight / 2, pAt = 0;
    const onDown = (e: PointerEvent) => {
      px = e.clientX;
      py = e.clientY;
      pAt = performance.now();
    };
    window.addEventListener("pointerdown", onDown, { capture: true, passive: true });

    const bagIcon = (): HTMLElement | null => {
      const candidates = [
        ...document.querySelectorAll<HTMLElement>('.xd-item[aria-label^="Cart"], .snav-item[aria-label^="Cart"], button[aria-label^="Shopping Bag"]'),
      ];
      return (
        candidates.find((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight && getComputedStyle(el).visibility !== "hidden";
        }) || null
      );
    };

    const onAdded = () => {
      const target = bagIcon();
      if (!target) return;
      const t = target.getBoundingClientRect();
      const tx = t.left + t.width / 2;
      const ty = t.top + t.height / 2;
      const fresh = performance.now() - pAt < 2500;
      const sx = fresh ? px : window.innerWidth / 2;
      const sy = fresh ? py : window.innerHeight / 2;
      const jiggle = () => {
        target.animate(
          [{ transform: "scale(1)" }, { transform: "scale(1.25) rotate(-10deg)" }, { transform: "scale(.95) rotate(8deg)" }, { transform: "scale(1)" }],
          { duration: 520, easing: "ease-out" },
        );
        sparkle(tx, ty, 12, 800, 46);
      };
      if (reduce) {
        jiggle();
        return;
      }
      const gift = document.createElement("div");
      gift.innerHTML = GIFT;
      gift.style.cssText = `position:fixed;left:0;top:0;width:34px;height:34px;margin:-17px 0 0 -17px;z-index:2147483000;pointer-events:none;filter:drop-shadow(0 6px 10px rgba(0,0,0,.3))`;
      document.body.appendChild(gift);
      const mx = (sx + tx) / 2;
      const my = Math.min(sy, ty) - Math.max(80, Math.abs(tx - sx) * 0.25);
      const frames: Keyframe[] = [];
      for (let i = 0; i <= 12; i++) {
        const u = i / 12;
        const x = (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * mx + u * u * tx;
        const y = (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * my + u * u * ty;
        frames.push({ transform: `translate(${x}px, ${y}px) rotate(${u * 360}deg) scale(${1.15 - u * 0.55})` });
      }
      const a = gift.animate(frames, { duration: 750, easing: "cubic-bezier(.4,0,.6,1)" });
      a.onfinish = () => {
        gift.remove();
        jiggle();
      };
    };
    window.addEventListener("sentire:added", onAdded);
    return () => {
      window.removeEventListener("pointerdown", onDown, { capture: true } as EventListenerOptions);
      window.removeEventListener("sentire:added", onAdded);
    };
  }, []);

  return (
    <div className="xsnow" aria-hidden>
      <style>{SNOW}</style>
      <i />
      <i />
    </div>
  );
}

/** A tile of soft flakes: [x, y, radius, opacity] in a 400 x 520 box. */
const tile = (flakes: number[][]) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='520'>${flakes
      .map(([x, y, r, o]) => `<g opacity='${o}'><circle cx='${x}' cy='${y}' r='${r + 0.6}' fill='#96aac8' opacity='.55'/><circle cx='${x}' cy='${y}' r='${r}' fill='#fff'/></g>`)
      .join("")}</svg>`,
  )}")`;
// Two sheets of flakes sliding down at different speeds. They move by exactly
// one tile and start over, so the GPU plays them and the page does nothing.
const SNOW = `
.xsnow { position:fixed; inset:0; overflow:hidden; pointer-events:none; z-index:45; contain:strict; }
.xsnow i { position:absolute; left:-20px; right:-20px; top:-520px; bottom:0; animation: xsnow 26s linear infinite; }
.xsnow i:nth-child(1) { background-image:${tile([[40, 60, 2.2, 0.6], [170, 210, 1.6, 0.5], [300, 110, 2.5, 0.55], [350, 400, 1.8, 0.5], [95, 440, 2.3, 0.6], [230, 345, 1.4, 0.45]])}; }
.xsnow i:nth-child(2) { background-image:${tile([[120, 130, 1, 0.45], [260, 60, 1.2, 0.4], [370, 260, 1, 0.45], [30, 300, 1.2, 0.4], [200, 470, 1, 0.45]])}; animation-duration:41s; }
@keyframes xsnow { from { transform:translate3d(0,0,0); } to { transform:translate3d(0,520px,0); } }
@media (max-width:767px) { .xsnow i:nth-child(2) { display:none; } }
@media (prefers-reduced-motion:reduce) { .xsnow { display:none; } }
`;

const GIFT =
  '<svg viewBox="0 0 40 40" width="34" height="34"><rect x="6" y="16" width="28" height="20" rx="2" fill="#c8102e"/><rect x="4" y="11" width="32" height="7" rx="1.5" fill="#e0213f"/><rect x="18" y="11" width="4" height="25" fill="#f3cf73"/><path d="M20 11c-3-7-11-7-10-1 .6 3 6 2 10 1Zm0 0c3-7 11-7 10-1-.6 3-6 2-10 1Z" fill="#f3cf73"/></svg>';

/** A few gold sparkles at a point, drifting out and fading. */
function sparkle(x: number, y: number, n: number, ms: number, spread: number) {
  for (let i = 0; i < n; i++) {
    const s = document.createElement("span");
    const size = 3 + Math.random() * 4;
    s.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:${size}px;height:${size}px;margin:${-size / 2}px 0 0 ${-size / 2}px;border-radius:50%;background:#ffe39a;box-shadow:0 0 8px 2px rgba(255,205,110,.75);pointer-events:none;z-index:2147483000`;
    document.body.appendChild(s);
    const ang = Math.random() * Math.PI * 2;
    const d = spread * (0.4 + Math.random() * 0.6);
    const a = s.animate(
      [
        { transform: "translate(0,0) scale(1)", opacity: 1 },
        { transform: `translate(${Math.cos(ang) * d}px, ${Math.sin(ang) * d + 10}px) scale(.2)`, opacity: 0 },
      ],
      { duration: ms * (0.7 + Math.random() * 0.5), easing: "cubic-bezier(.2,.8,.4,1)" },
    );
    a.onfinish = () => s.remove();
  }
}
