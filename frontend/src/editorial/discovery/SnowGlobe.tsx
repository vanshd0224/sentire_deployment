import { useEffect, useRef } from "react";

/**
 * Christmas: a glass snow globe around the turning Discovery case. Snow
 * swirls inside the glass and churns harder while the case is dragged, like
 * shaking a real globe. It sits over the stage and lets every touch through.
 */
export default function SnowGlobe() {
  const wrap = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const w = wrap.current;
    const c = canvas.current;
    if (!w || !c || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const stage = w.parentElement;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let size = 0, raf = 0, shake = 0, on = true;
    const flakes: { a: number; r: number; s: number; z: number; y: number }[] = [];
    const fit = () => {
      size = c.clientWidth;
      c.width = size * dpr;
      c.height = size * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      flakes.length = 0;
      for (let i = 0; i < 70; i++) {
        flakes.push({ a: Math.random() * Math.PI * 2, r: Math.random(), s: 0.6 + Math.random() * 1.8, z: Math.random(), y: Math.random() });
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(c);
    // dragging the case shakes the globe
    const kick = () => (shake = Math.min(1, shake + 0.08));
    stage?.addEventListener("pointermove", (e) => {
      if (e.buttons) kick();
    });
    stage?.addEventListener("pointerdown", () => (shake = Math.min(1, shake + 0.4)));
    const io = new IntersectionObserver(([e]) => (on = e.isIntersecting));
    io.observe(w);
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!on) return;
      shake = Math.max(0, shake - dt * 0.35);
      const R = size / 2;
      ctx.clearRect(0, 0, size, size);
      ctx.save();
      ctx.beginPath();
      ctx.arc(R, R, R * 0.96, 0, Math.PI * 2);
      ctx.clip();
      for (const f of flakes) {
        // calm: drift down; shaken: whirl round the centre
        f.a += dt * (0.15 + shake * 3.2) * (f.z > 0.5 ? 1 : -1);
        f.y += dt * (0.05 + f.z * 0.05) * (1 - shake * 0.8);
        if (f.y > 1) f.y = 0;
        const swirlR = R * (0.25 + f.r * 0.7);
        const cx = R + Math.cos(f.a) * swirlR * shake + (f.r - 0.5) * R * 1.6 * (1 - shake);
        const cy = (1 - shake) * (f.y * size) + shake * (R + Math.sin(f.a) * swirlR * 0.9);
        // a soft blue-grey rim so the flakes show on the light page
        ctx.globalAlpha = 0.5 + f.z * 0.45;
        ctx.fillStyle = "rgba(120,145,190,0.55)";
        ctx.beginPath();
        ctx.arc(cx, cy, f.s + 0.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(cx, cy, f.s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <div ref={wrap} className="sg" aria-hidden>
      <style>{`
        .sg { position:absolute; left:50%; top:50%; width:min(86%, 108%); aspect-ratio:1; max-width:min(78vh, 560px);
          transform: translate(-50%, -52%); pointer-events:none; z-index:2; }
        @media (max-width: 767px) { .sg { width: min(92vw, 128%); max-width: 300px; } }
        .sg-glass { position:absolute; inset:0; border-radius:50%;
          background:
            radial-gradient(circle at 30% 24%, rgba(255,255,255,.7) 0 6%, rgba(255,255,255,.15) 15%, transparent 28%),
            radial-gradient(circle at 50% 50%, rgba(200,220,255,.06) 55%, rgba(150,180,230,.16) 80%, rgba(120,150,210,.32) 97%, rgba(120,150,210,.5) 99.5%);
          box-shadow: inset 0 -20px 40px rgba(120,150,210,.12), 0 18px 40px rgba(60,80,120,.12); }
        .sg-glass::after { content:''; position:absolute; left:14%; top:10%; width:30%; height:18%; border-radius:50%;
          border-top: 3px solid rgba(255,255,255,.55); transform: rotate(-28deg); filter: blur(.6px); }
        .sg canvas { position:absolute; inset:0; width:100%; height:100%; }
        .sg-drift { position:absolute; left:12%; right:12%; bottom:4%; height:14%; border-radius: 0 0 50% 50% / 0 0 100% 100%;
          background: radial-gradient(ellipse at 50% 0%, rgba(255,255,255,.9), rgba(235,242,255,.75) 55%, transparent 72%); opacity:.8; }
        .sg-base { position:absolute; left:50%; bottom:-11%; width:64%; height:15%; transform:translateX(-50%);
          border-radius: 8px 8px 22px 22px / 8px 8px 40px 40px;
          background: linear-gradient(180deg, #2a2a2a, #0d0d0d 60%, #000); box-shadow: 0 14px 24px rgba(0,0,0,.45), inset 0 2px 0 rgba(217,180,90,.7); }
        .sg-base::before { content:'SENTIRE'; position:absolute; inset:0; display:flex; align-items:center; justify-content:center;
          font-family: var(--font-sans); letter-spacing:.32em; font-size: clamp(9px, 1.1vw, 13px); color:#d9e94a; }
      `}</style>
      <canvas ref={canvas} />
      <span className="sg-glass" />
    </div>
  );
}
