import { forwardRef, memo, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { ALL_PERFUMES } from "../../data/perfumes";
import { BUY3 } from "../../utils/offers";

/*
 * The price crash of the Christmas hero: a trading chart in the night sky.
 * It climbs, stops at what three of our dearest 50 ml cost, and falls off a
 * cliff to the ₹2,999 they cost together; the red arrow's hit opens the sack.
 * Every figure is our own price and the running offer (utils/offers).
 *
 * The chart is one still picture. It's drawn by a window sliding open over it
 * (its contents slide back by as much) with the arrowhead at the window's
 * edge, so the GPU plays it all: transform and opacity only.
 */

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const dearest = ALL_PERFUMES.filter((p) => p.prices[50]).sort((a, b) => b.prices[50] - a.prices[50]);
const TOP = dearest.find((p) => p.id === "white-oud") ?? dearest[0];
const TOP3 = TOP.prices[50] * 3;

type Pt = { x: number; y: number };
export type CrashBox = {
  W: number;
  H: number;
  phone: boolean;
  word: { left: number; top: number; bottom: number };
  timer: { left: number; right: number; bottom: number };
  copy: { top: number; right: number };
  tip: Pt; // where the arrow lands
};
export type CrashHandle = { play: (track: (a: Animation) => void, onHit: () => void) => void; show: () => void };

/** The chart's corners: up to the peak, then down to the tip. x always grows. */
function corners({ W, phone, word, timer, copy, tip }: CrashBox): { up: Pt[]; down: Pt[] } {
  const b = timer.bottom;
  if (phone) {
    // up under the timer, down the free column right of the words
    const col = Math.max(copy.right + 16, W * 0.68);
    const px = Math.min(col - 14, W * 0.62);
    const deep = tip.y - b;
    const w = tip.x - col;
    return {
      up: [{ x: 0, y: b + 46 }, { x: W * 0.14, y: b + 32 }, { x: W * 0.22, y: b + 41 }, { x: W * 0.4, y: b + 20 }, { x: W * 0.48, y: b + 30 }, { x: px, y: b + 12 }],
      down: [{ x: col + w * 0.18, y: b + deep * 0.3 }, { x: col + w * 0.38, y: b + deep * 0.2 }, { x: col + w * 0.62, y: b + deep * 0.6 }, { x: col + w * 0.8, y: b + deep * 0.48 }, tip],
    };
  }
  const l = word.left;
  const low = copy.top;
  const mid = timer.left + (timer.right - timer.left) * 0.44;
  const dip = mid > copy.right + 30 ? 0.62 : 0.16; // tablets: stay above the words
  return {
    up: [{ x: 0, y: low - 34 }, { x: l * 0.2, y: low - 72 }, { x: l * 0.32, y: low - 50 }, { x: l * 0.56, y: (low + word.bottom) / 2 - 26 }, { x: l * 0.66, y: (low + word.bottom) / 2 - 6 }, { x: l - 78, y: word.top - 4 }],
    down: [
      { x: l - 6, y: b + 20 },
      { x: l + (timer.left - l) * 0.5, y: b - 22 },
      { x: mid, y: b + (tip.y - b) * dip },
      { x: Math.min(timer.right + 10, tip.x - 100), y: b + (tip.y - b) * dip * 0.32 },
      tip,
    ],
  };
}

// the same small shivers every time
const shiver = (n: number) => ((Math.sin(n * 127.1) * 43758.5453) % 1) * 2;
function rough(from: Pt, pts: Pt[], size: number, smoothEnd: boolean): Pt[] {
  const out: Pt[] = [];
  let a = from;
  pts.forEach((b, k) => {
    const last = smoothEnd && k === pts.length - 1;
    const n = last ? 1 : Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / (size * 5)));
    for (let i = 1; i <= n; i++) {
      const u = i / n;
      const j = i < n ? shiver(k * 31 + i) * size : 0;
      out.push({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u + j });
    }
    a = b;
  });
  return out;
}

const PriceCrash = forwardRef<CrashHandle, { box: CrashBox }>(function PriceCrash({ box }, ref) {
  const win = useRef<HTMLDivElement | null>(null);
  const inner = useRef<HTMLDivElement | null>(null);
  const head = useRef<HTMLDivElement | null>(null);
  const label = useRef<HTMLDivElement | null>(null);
  const pill = useRef<HTMLDivElement | null>(null);
  const burst = useRef<HTMLDivElement | null>(null);
  const { W, H, phone, tip } = box;

  const g = useMemo(() => {
    const c = corners(box);
    const up = [c.up[0], ...rough(c.up[0], c.up.slice(1), phone ? 3 : 5, false)];
    const peak = c.up[c.up.length - 1];
    const down = [peak, ...rough(peak, c.down, phone ? 4 : 7, true)];
    const all = [...up, ...down.slice(1)];
    const yAt = (x: number) => {
      for (let i = 1; i < all.length; i++)
        if (x <= all[i].x) {
          const a = all[i - 1];
          const b = all[i];
          return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x || 1);
        }
      return all[all.length - 1].y;
    };
    const step = phone ? 9 : 17;
    const candles: { x: number; a: number; b: number; hi: number; lo: number; up: boolean }[] = [];
    for (let x = step; x < tip.x - step; x += step) {
      const a = yAt(x - step / 2);
      const b = yAt(x + step / 2);
      const r = Math.abs(shiver(x));
      const mid = (a + b) / 2;
      const half = Math.max(phone ? 4 : 7, Math.abs(b - a) / 2 + r * (phone ? 3 : 6));
      candles.push({ x, a: mid - half, b: mid + half, hi: mid - half - (phone ? 3 : 6) - r * 8, lo: mid + half + (phone ? 3 : 6) + r * 6, up: b <= a });
    }
    const line = (p: Pt[]) => p.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" ");
    const a = down[down.length - 2];
    return { peak, up: line(up), down: line(down), candles, yAt, endAngle: (Math.atan2(tip.y - a.y, tip.x - a.x) * 180) / Math.PI };
  }, [box, phone, tip]);

  const last = `translate3d(${tip.x}px,${tip.y}px,0) rotate(${g.endAngle.toFixed(1)}deg)`;
  useImperativeHandle(ref, () => {
    const show = () => {
      if (win.current) win.current.style.transform = "none";
      if (inner.current) inner.current.style.transform = "none";
      if (head.current) head.current.style.opacity = "1";
      if (label.current) label.current.style.opacity = "1";
    };
    return {
      show,
      play: (track, onHit) => {
        if (!win.current || !inner.current || !head.current || !pill.current || !label.current || !burst.current) return onHit();
        // climb, hang at the top for a moment, then drop faster and faster
        const CLIMB = 800;
        const HANG = 260;
        const FALL = 780;
        const ms = CLIMB + HANG + FALL;
        const xAt = (t: number) => {
          if (t < CLIMB) return g.peak.x * (1 - (1 - t / CLIMB) ** 1.6);
          if (t < CLIMB + HANG) return g.peak.x;
          return g.peak.x + (tip.x - g.peak.x) * ((t - CLIMB - HANG) / FALL) ** 1.45;
        };
        const N = 64;
        const w: Keyframe[] = [];
        const i: Keyframe[] = [];
        const h: Keyframe[] = [];
        const p: Keyframe[] = [];
        for (let k = 0; k <= N; k++) {
          const t = (k / N) * ms;
          const x = xAt(t);
          const y = g.yAt(x);
          const back = Math.max(0, x - (phone ? 9 : 16));
          const ang = k === N || t > ms - 130 ? g.endAngle : (Math.atan2(y - g.yAt(back), x - back || 1) * 180) / Math.PI;
          w.push({ transform: `translate3d(${(x - W).toFixed(1)}px,0,0)` });
          i.push({ transform: `translate3d(${(W - x).toFixed(1)}px,0,0)` });
          h.push({ transform: `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${ang.toFixed(1)}deg)`, opacity: 1 });
          p.push({ transform: `translate3d(${Math.min(W - 44, x).toFixed(1)}px,${(y - (phone ? 30 : 44)).toFixed(1)}px,0)` });
        }
        const o = { duration: ms, easing: "linear", fill: "backwards" } as const;
        const run = (el: Element, f: Keyframe[], opt: KeyframeAnimationOptions) => {
          const a = el.animate(f, opt);
          track(a);
          return a;
        };
        run(win.current, w, o);
        run(inner.current, i, o);
        run(pill.current, p, o);
        run(pill.current, [{ opacity: 0 }, { opacity: 1, offset: 0.06 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }], { duration: FALL + 60, delay: CLIMB + HANG });
        run(label.current, [{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: CLIMB, fill: "backwards" });
        const hit = run(head.current, h, o);
        show();
        // the price on the arrow falls with it, then the tag takes over
        const n = pill.current;
        const t0 = performance.now() + CLIMB + HANG;
        let shown = -1;
        n.textContent = inr(TOP3);
        const count = window.setInterval(() => {
          const u = Math.max(0, Math.min(1, (performance.now() - t0) / FALL));
          const k = Math.floor(u * 14);
          if (k !== shown) n.textContent = inr(Math.round(TOP3 + (BUY3 - TOP3) * (shown = k) / 14));
          if (u >= 1) window.clearInterval(count);
        }, 40);
        hit.oncancel = () => window.clearInterval(count);
        hit.onfinish = () => {
          [...(burst.current?.children ?? [])].forEach((c, k) => {
            if (k === 0) return void run(c, [{ transform: "scale(.1)", opacity: 0.9 }, { transform: "scale(1)", opacity: 0 }], { duration: 620, easing: "cubic-bezier(.1,.7,.3,1)" });
            const a = Math.PI * (1.08 + (0.84 * k) / 13); // up and out
            const r = (phone ? 70 : 130) * (0.6 + Math.abs(shiver(k)) * 0.35);
            const x = Math.cos(a) * r;
            const y = Math.sin(a) * r;
            run(c, [
              { transform: "translate3d(0,0,0) scale(.4) rotate(0deg)", opacity: 1, easing: "cubic-bezier(.1,.6,.5,1)" },
              { transform: `translate3d(${x.toFixed(0)}px,${y.toFixed(0)}px,0) scale(1) rotate(${k * 70}deg)`, opacity: 1, offset: 0.42, easing: "cubic-bezier(.5,0,.9,.6)" },
              { transform: `translate3d(${(x * 1.5).toFixed(0)}px,${(phone ? 70 : 130)}px,0) scale(.9) rotate(${k * 150}deg)`, opacity: 0 },
            ], { duration: 1100 + (k % 4) * 120 });
          });
          onHit();
        };
      },
    };
  }, [g, W, phone, tip]);

  return (
    <div className="xh-crash" aria-hidden>
      <style>{`
        .xh-crash { position:absolute; inset:0; pointer-events:none; }
        .xh-crash-win { position:absolute; inset:0; z-index:2; overflow:hidden; transform: translate3d(-100%,0,0); }
        .xh-crash-in { position:absolute; inset:0; transform: translate3d(100%,0,0); }
        .xh-crash svg { position:absolute; left:0; top:0; display:block; }
        .xh-crash-head { position:absolute; left:0; top:0; width:0; height:0; opacity:0; z-index:4; transform: ${last}; }
        .xh-crash-head svg { overflow:visible; }
        .xh[data-phase="open"] .xh-crash-head svg { animation: xhHit .9s ease-in-out .5s 5; }
        @keyframes xhHit { 50% { transform: translate3d(-10px,0,0) scale(1.1); } }
        @media (prefers-reduced-motion: reduce) { .xh-crash-head svg { animation:none !important; } }
        .xh-crash-label { position:absolute; z-index:2; opacity:0; white-space:nowrap; color:#fbf6ec; line-height:1.15; transform: translate(${phone ? "0,0" : "-100%,-50%"}); }
        .xh-crash-label small { display:block; font-size:${phone ? 9.5 : 12}px; font-weight:600; color:#bfe9cd; }
        .xh-crash-label b { display:block; font-family:var(--font-display); font-size:${phone ? 15 : 24}px; letter-spacing:-.02em; font-variant-numeric:tabular-nums; }
        .xh-crash-pill { position:absolute; z-index:4; left:0; top:0; opacity:0; margin-left:${phone ? -32 : 34}px; border-radius:8px; background:#e5132d; color:#fff; font-weight:800;
          font-family:var(--font-display); font-size:${phone ? 13 : 19}px; line-height:1; padding:${phone ? "5px 8px" : "7px 11px"}; font-variant-numeric:tabular-nums; box-shadow:0 6px 20px rgba(229,19,45,.5); }
        .xh-crash-burst { position:absolute; z-index:4; left:${tip.x}px; top:${tip.y}px; width:0; height:0; }
        .xh-crash-burst i { position:absolute; left:-8px; top:-8px; width:16px; height:16px; border-radius:50%; opacity:0; display:grid; place-items:center;
          background: radial-gradient(circle at 35% 30%, #fff3c4, #f1c552 55%, #b27d1f); color:#6b1422; font:800 10px/1 var(--font-sans); font-style:normal; }
        .xh-crash-burst i.r { border-radius:2px; width:9px; height:9px; background:#ff3148; }
        .xh-crash-burst i.ring { left:${phone ? -80 : -150}px; top:${phone ? -80 : -150}px; width:${phone ? 160 : 300}px; height:${phone ? 160 : 300}px; background:none; border:${phone ? 4 : 7}px solid #ff4257; border-radius:50%; }
      `}</style>
      <div ref={win} className="xh-crash-win">
        <div ref={inner} className="xh-crash-in">
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
            <g opacity={phone ? 0.5 : 0.62}>
              {g.candles.map((c) => (
                <g key={c.x} fill={c.up ? "#1fb866" : "#e5203a"}>
                  <rect x={c.x - 0.75} y={c.hi} width={1.5} height={c.lo - c.hi} />
                  <rect x={c.x - (phone ? 2.75 : 5)} y={c.a} width={phone ? 5.5 : 10} height={c.b - c.a} rx={1.5} />
                </g>
              ))}
            </g>
            <g fill="none" strokeLinejoin="round" strokeLinecap="round">
              <polyline points={g.up} stroke="#2fe07f" strokeOpacity={0.2} strokeWidth={phone ? 8 : 13} />
              <polyline points={g.up} stroke="#4df096" strokeWidth={phone ? 2.5 : 4} />
              <polyline points={g.down} stroke="#ff1f3d" strokeOpacity={0.16} strokeWidth={phone ? 19 : 36} />
              <polyline points={g.down} stroke="#ff1f3d" strokeOpacity={0.3} strokeWidth={phone ? 11 : 22} />
              <polyline points={g.down} stroke="#ff2f4a" strokeWidth={phone ? 6 : 12} />
            </g>
          </svg>
        </div>
      </div>
      <div ref={label} className="xh-crash-label" hidden={!phone && g.peak.x < 150} style={phone ? { left: g.peak.x + 12, top: g.peak.y - 5 } : { left: g.peak.x - 30, top: g.peak.y + 12 }}>
        <small>3 × {TOP.name} 50 ml</small>
        <b>{inr(TOP3)}</b>
      </div>
      <div ref={head} className="xh-crash-head">
        <svg width="1" height="1">
          <g transform={`scale(${phone ? 0.72 : 1.35})`}>
            <path d="M4 0 L-46 -33 L-34 0 L-46 33 Z" fill="#ff1f3d" fillOpacity=".25" stroke="#ff1f3d" strokeOpacity=".25" strokeWidth="14" strokeLinejoin="round" />
            <path d="M4 0 L-46 -33 L-34 0 Z" fill="#ff5a6e" />
            <path d="M4 0 L-46 33 L-34 0 Z" fill="#d40f2a" />
          </g>
        </svg>
      </div>
      <div ref={pill} className="xh-crash-pill" />
      <div ref={burst} className="xh-crash-burst">
        {Array.from({ length: 14 }, (_, k) => (
          <i key={k} className={k === 0 ? "ring" : k % 3 === 0 ? "r" : undefined}>{k === 0 || k % 3 === 0 ? "" : "₹"}</i>
        ))}
      </div>
    </div>
  );
});
export default memo(PriceCrash);

/** The tape along the bottom: what any three of each 50 ml cost, and the fall to the offer. */
const TAPE = ALL_PERFUMES.filter((p) => (p.prices[50] ?? 0) * 3 > BUY3)
  .map((p) => ({ id: p.id, name: p.name, was: p.prices[50] * 3, off: Math.round((1 - BUY3 / (p.prices[50] * 3)) * 100) }))
  .sort((a, b) => b.off - a.off);

export const CrashTape = memo(function CrashTape() {
  const el = useRef<HTMLDivElement | null>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!el.current) return;
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting));
    io.observe(el.current);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={el} className="xh-tape" data-on={on || undefined} aria-hidden>
      <style>{`
        .xh-tape { position:absolute; left:0; right:0; bottom:0; height:36px; z-index:5; overflow:hidden; display:flex; align-items:center;
          background:#070b14; border-top:1px solid rgba(255,49,72,.55); color:#fbf6ec; font-size:13px; font-weight:600; white-space:nowrap; font-variant-numeric:tabular-nums; }
        .xh-tape > div { display:flex; width:max-content; animation: xhTape 46s linear infinite; animation-play-state: paused; }
        .xh-tape[data-on] > div { animation-play-state: running; }
        .xh-tape span { display:inline-flex; gap:8px; padding:0 18px; align-items:baseline; }
        .xh-tape s { opacity:.6; } .xh-tape b { color:#ff5266; font-weight:800; }
        @keyframes xhTape { to { transform: translate3d(-50%,0,0); } }
        @media (max-width:767px) { .xh-tape { height:28px; font-size:11.5px; } .xh-tape span { padding:0 12px; gap:6px; } }
        @media (prefers-reduced-motion: reduce) { .xh-tape > div { animation:none; } }
      `}</style>
      <div>
        {[0, 1].flatMap((k) =>
          TAPE.map((t) => (
            <span key={k + t.id}>
              3 × {t.name} 50 ml <s>{inr(t.was)}</s> {inr(BUY3)} <b>▼ {t.off}%</b>
            </span>
          )),
        )}
      </div>
    </div>
  );
});
