import { useEffect, useRef } from "react";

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
  const canvas = useRef<HTMLCanvasElement | null>(null);

  // ── snowfall ──
  useEffect(() => {
    const c = canvas.current;
    if (!c || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const dpr = 1; // soft dots: full resolution buys nothing but cost
    let w = 0, h = 0, raf = 0;
    const flakes: { x: number; y: number; r: number; s: number; d: number; a: number }[] = [];
    const size = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      c.width = w * dpr;
      c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = w < 768 ? 14 : 32;
      flakes.length = 0;
      for (let i = 0; i < n; i++) {
        flakes.push({ x: Math.random() * w, y: Math.random() * h, r: 0.8 + Math.random() * 1.9, s: 14 + Math.random() * 26, d: Math.random() * 6, a: 0.25 + Math.random() * 0.4 });
      }
    };
    size();
    window.addEventListener("resize", size);
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (document.hidden || now - last < 32) return; // ~30 fps is plenty for snow
      const dt = Math.min(0.08, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.s * dt;
        f.x += Math.sin(now / 1100 + f.d) * 10 * dt;
        if (f.y > h + 4) {
          f.y = -4;
          f.x = Math.random() * w;
        }
        // a soft grey rim so a flake still shows on the paper-white pages
        ctx.globalAlpha = f.a;
        ctx.fillStyle = "rgba(150,170,200,0.55)";
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r + 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
    };
  }, []);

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
    <canvas
      ref={canvas}
      aria-hidden
      style={{ position: "fixed", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 45 }}
    />
  );
}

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
