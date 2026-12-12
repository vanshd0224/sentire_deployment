import { useEffect, useMemo, useRef, useState } from "react";
import { ALL_PERFUMES, type PerfumeProduct } from "../../data/perfumes";
import { usePrefersReducedMotion } from "../motion";
import type { PageName } from "../../types/appTypes";
import type { PerfumeFilterOptions } from "../../components/Navbar";

/**
 * Christmas hero: night over a snowy Hawa Mahal. Santa's sleigh crosses the
 * sky; the perfume he sprays leaves a gold trail that spells SENTIRE; he
 * drops a velvet sack that lands in the snow, opens, and the eleven bottles
 * rise out of it into a fan you can tap.
 *
 * The words and the night are there from the first paint; the scene plays
 * once the pictures are in, only while it is on screen, and every so often
 * Santa crosses again in the distance. Reduced motion shows the last frame.
 */

const SLEIGH_AR = 482 / 1600; // height / width of /xmas/sleigh.webp
const NOZZLE = { x: 0.683, y: 0.05 }; // the bottle Santa holds up
const REAR = { x: 0.9, y: 0.5 }; // where the sack leaves the sleigh
const MOUTH = 0.13; // the sack's opening, from its top, as a share of its height

// left to right; Purple Oud, the exclusive, in the middle
const FAN_IDS = ["calantha", "deep-crush", "mirai", "midnight", "herrlich", "purple-oud", "0809", "rich", "seductive", "personna", "white-oud"];

type Particle = { el: HTMLSpanElement; x: number; y: number; vx: number; vy: number; g: number; age: number; life: number };

export default function ChristmasHero({
  onNavigate,
}: {
  onNavigate?: (page: PageName, filters?: PerfumeFilterOptions) => void;
  onSelectProduct?: (p: PerfumeProduct) => void;
}) {
  const reduce = usePrefersReducedMotion();
  const section = useRef<HTMLElement | null>(null);
  const sleigh = useRef<HTMLImageElement | null>(null);
  const word = useRef<HTMLDivElement | null>(null);
  const sackBox = useRef<HTMLDivElement | null>(null);
  const sackFall = useRef<HTMLDivElement | null>(null);
  const sprayPuff = useRef<HTMLSpanElement | null>(null);
  const fx = useRef<HTMLDivElement | null>(null);
  const snow = useRef<HTMLCanvasElement | null>(null);

  const [phase, setPhase] = useState<"wait" | "fly" | "landed" | "open">("wait");
  const [written, setWritten] = useState(false);
  const [bgReady, setBgReady] = useState(false);
  const [phone, setPhone] = useState(() => typeof window !== "undefined" && window.innerWidth < 768);
  // the stage sits in the room right of the words; the fan fits that room
  const [stage, setStage] = useState({ x: 0, r: 220, h: 118 });

  const bottles = useMemo(
    () =>
      FAN_IDS.map((id) => {
        const p = ALL_PERFUMES.find((x) => x.id === id);
        const from = p ? Math.min(...p.sizes.map((s) => p.prices[s])) : 0;
        return { id, p, name: p?.name ?? id, from, src: `/xmas/bottles/${id}.webp` };
      }),
    [],
  );
  const lowest = Math.min(...bottles.map((b) => b.from).filter(Boolean));

  // the fan's size follows the stage
  useEffect(() => {
    const fit = () => {
      const w = document.documentElement.clientWidth || window.innerWidth;
      setPhone(w < 768);
      if (w < 768) {
        const r = Math.min(140, w * 0.36);
        setStage({ x: w / 2, r, h: 56 });
        return;
      }
      const cw = Math.min(w, 1440);
      const pad = w >= 1024 ? 56 : 40;
      const textRight = (w - cw) / 2 + pad + Math.min(560, cw * 0.46);
      const room = w - textRight - 24;
      let r = Math.max(120, Math.min(250, (room / 2 - 30) / Math.sin((62 * Math.PI) / 180)));
      // and below the logo in the sky: the fan rises about 1.2 r above the sack's mouth
      const H = Math.min(900, Math.max(660, window.innerHeight - 96));
      const logoBottom = H * 0.08 + Math.min(740, Math.max(420, w * 0.5)) * (115 / 795);
      for (let k = 0; k < 2; k++) {
        const sackH = Math.min(200, Math.max(130, r * 0.8)) * (741 / 600);
        const mouth = H - 44 - sackH * (1 - 0.13);
        r = Math.max(110, Math.min(r, (mouth - logoBottom - 14) / 1.2));
      }
      setStage({ x: textRight + 12 + room / 2, r, h: Math.round(r * 0.5) });
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  // ── the scene ────────────────────────────────────────────────────────
  useEffect(() => {
    const sec = section.current;
    const sl = sleigh.current;
    const wm = word.current;
    const box = sackBox.current;
    const fall = sackFall.current;
    const layer = fx.current;
    const puff = sprayPuff.current;
    if (!sec || !sl || !wm || !box || !fall || !layer || !puff) return;

    if (reduce) {
      wm.style.clipPath = "none";
      setWritten(true);
      setPhase("open");
      return;
    }

    // a pool of little spans: gold mist from the bottle, snow from the landing
    const pool: Particle[] = [];
    const free: HTMLSpanElement[] = [];
    for (let i = 0; i < 90; i++) {
      const el = document.createElement("span");
      el.className = "xh-p";
      layer.appendChild(el);
      free.push(el);
    }
    const emit = (x: number, y: number, kind: "gold" | "snow", vx: number, vy: number, g: number, life: number) => {
      const el = free.pop();
      if (!el) return;
      el.dataset.kind = kind;
      const s = kind === "gold" ? 2 + Math.random() * 4 : 3 + Math.random() * 5;
      el.style.width = el.style.height = `${s}px`;
      el.style.opacity = "1";
      pool.push({ el, x, y, vx, vy, g, age: 0, life });
    };

    let W = 0, H = 0, sw = 0, sh = 0, y0 = 0, wmL = 0, wmR = 0, sackCX = 0, sackTop = 0, sackH = 0;
    const measure = () => {
      const r = sec.getBoundingClientRect();
      W = r.width;
      H = r.height;
      const isPhone = W < 768;
      sw = isPhone ? Math.min(W * 0.98, 520) : Math.min(Math.max(W * 0.5, 560), 880);
      sh = sw * SLEIGH_AR;
      y0 = isPhone ? 16 : Math.max(18, H * 0.04);
      sl.style.width = `${sw}px`;
      const w = wm.getBoundingClientRect();
      wmL = w.left - r.left;
      wmR = w.right - r.left;
      const b = box.getBoundingClientRect();
      sackCX = b.left - r.left + b.width / 2;
      sackTop = b.top - r.top;
      sackH = b.height;
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(sec);

    let raf = 0, last = 0, t = 0;
    let mode: "intro" | "ambient" | "idle" = "idle";
    let T = 6;
    let dropAt = -1, landed = false, sprayDone = false, startY = 0;
    let visible = false, started = false, nextAmbient = 0;

    const setSleigh = (x: number, y: number, s: number, rot: number) => {
      sl.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${rot}deg) scale(${s})`;
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      if (!visible) return;
      t += dt;

      // particles
      for (let i = pool.length - 1; i >= 0; i--) {
        const p = pool[i];
        p.age += dt;
        if (p.age >= p.life) {
          p.el.style.opacity = "0";
          free.push(p.el);
          pool.splice(i, 1);
          continue;
        }
        p.vy += p.g * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
        p.el.style.opacity = String(1 - p.age / p.life);
      }

      if (mode === "idle") {
        if (!pool.length && performance.now() > nextAmbient && nextAmbient) startAmbient();
        return;
      }

      const amb = mode === "ambient";
      const s = amb ? 0.42 : 1;
      const p = Math.min(1, t / T);
      const width = sw * s;
      const x = W + 30 - (W + width + 60) * p;
      const bob = Math.sin(t * 5.2) * (amb ? 2 : 5);
      const y = (amb ? y0 * 0.6 : y0) + bob;
      sl.style.opacity = amb ? "0.85" : "1";
      setSleigh(x, y, s, Math.sin(t * 5.2 + 1) * 0.8);

      if (!amb) {
        // the spray writes SENTIRE right behind the bottle
        const nx = x + NOZZLE.x * sw;
        const ny = y + NOZZLE.y * sh;
        const spraying = nx < wmR + 40 && nx > wmL - 40;
        if (!sprayDone) {
          const reveal = Math.min(1, Math.max(0, (nx - wmL) / (wmR - wmL)));
          wm.style.clipPath = `inset(-30% 0 -30% ${reveal * 100}%)`;
          if (nx <= wmL) {
            sprayDone = true;
            wm.style.clipPath = "none";
            setWritten(true);
          }
        }
        puff.style.opacity = spraying ? "1" : "0";
        puff.style.transform = `translate3d(${nx}px, ${ny}px, 0)`;
        if (spraying) {
          for (let k = 0; k < 2; k++) {
            emit(nx, ny, "gold", 30 + Math.random() * 90, -10 + Math.random() * 50, 14, 0.9 + Math.random() * 0.9);
          }
        }

        // the drop, when the back of the sleigh is over the sack
        const rearX = x + REAR.x * sw;
        if (dropAt < 0) {
          const sr = sec.getBoundingClientRect();
          const b = box.getBoundingClientRect();
          sackCX = b.left - sr.left + b.width / 2;
          sackTop = b.top - sr.top;
          sackH = b.height;
        }
        if (dropAt < 0 && (rearX <= sackCX || p >= 0.9)) {
          dropAt = t;
          startY = y + REAR.y * sh - sackTop;
          setPhase("fly");
        }
        if (dropAt >= 0 && !landed) {
          const u = Math.min(1, (t - dropAt) / 0.85);
          const e = u * u; // gravity
          const dy = startY * (1 - e);
          const sc = 0.4 + 0.6 * e;
          const rot = -24 * (1 - e) + Math.sin(u * Math.PI) * 10;
          fall.style.opacity = "1";
          fall.style.transform = `translate3d(0, ${dy}px, 0) rotate(${rot}deg) scale(${sc})`;
          if (u >= 1) {
            landed = true;
            fall.style.transform = "";
            fall.classList.add("is-landed");
            const gy = sackTop + sackH * 0.96;
            for (let k = 0; k < 26; k++) {
              const dir = k % 2 ? 1 : -1;
              emit(sackCX + dir * (sackH * 0.2 + Math.random() * sackH * 0.2), gy, "snow",
                dir * (40 + Math.random() * 140), -(60 + Math.random() * 120), 260, 0.8 + Math.random() * 0.5);
            }
            setPhase("landed");
            window.setTimeout(() => setPhase("open"), 420);
          }
        }
      }

      if (p >= 1 && (amb || landed)) {
        sl.style.opacity = "0";
        puff.style.opacity = "0";
        mode = "idle";
        nextAmbient = performance.now() + (amb ? 18000 : 12000);
      }
    };

    const startIntro = () => {
      if (started) return;
      started = true;
      measure();
      fall.style.opacity = "0";
      wm.style.clipPath = "inset(-30% 0 -30% 100%)";
      mode = "intro";
      T = W < 768 ? 4.8 : 6.4;
      t = 0;
      raf = requestAnimationFrame(frame);
    };
    const startAmbient = () => {
      measure();
      mode = "ambient";
      T = W < 768 ? 7 : 9;
      t = 0;
    };

    // play once the sleigh and the sack have loaded and the hero is in view
    const ready = () => sl.complete && sl.naturalWidth > 0;
    let readyTimer = 0;
    const tryStart = () => {
      if (started || !visible) return;
      if (ready()) startIntro();
      else readyTimer = window.setTimeout(tryStart, 150);
    };
    let fallback = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible) {
          tryStart();
          // slow connection: don't leave an empty stage, show the last frame
          if (!fallback) {
            fallback = window.setTimeout(() => {
              if (started) return;
              started = true;
              wm.style.clipPath = "none";
              fall.style.opacity = "1";
              setWritten(true);
              setPhase("open");
            }, 7000);
          }
        }
      },
      { threshold: 0.25 },
    );
    io.observe(sec);
    sl.addEventListener("load", tryStart);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(readyTimer);
      clearTimeout(fallback);
      io.disconnect();
      ro.disconnect();
      sl.removeEventListener("load", tryStart);
      layer.querySelectorAll(".xh-p").forEach((n) => n.remove());
    };
  }, [reduce]);

  // ── falling snow ─────────────────────────────────────────────────────
  useEffect(() => {
    const c = snow.current;
    const sec = section.current;
    if (!c || !sec || reduce) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    let w = 0, h = 0, raf = 0, on = true;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const flakes: { x: number; y: number; r: number; s: number; d: number }[] = [];
    const size = () => {
      w = sec.clientWidth;
      h = sec.clientHeight;
      c.width = w * dpr;
      c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = w < 768 ? 45 : 90;
      flakes.length = 0;
      for (let i = 0; i < n; i++) {
        flakes.push({ x: Math.random() * w, y: Math.random() * h, r: 0.6 + Math.random() * 2.2, s: 18 + Math.random() * 40, d: Math.random() * 6 });
      }
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(sec);
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!on) return;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      for (const f of flakes) {
        f.y += f.s * dt;
        f.x += Math.sin((now / 1000 + f.d) * 0.9) * 12 * dt;
        if (f.y > h + 4) {
          f.y = -4;
          f.x = Math.random() * w;
        }
        ctx.globalAlpha = 0.35 + f.r / 4;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    raf = requestAnimationFrame(tick);
    const io = new IntersectionObserver(([e]) => (on = e.isIntersecting));
    io.observe(sec);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [reduce]);

  const openSanta = () => {
    const m = document.getElementById("sentire-suite-modal");
    if (m) m.classList.add("active");
  };


  return (
    <section
      ref={section}
      className="xh on-dark relative w-full overflow-hidden"
      data-phase={phase}
      aria-label="SENTIRE Christmas gifts"
    >
      <style>{`
        .xh { background: linear-gradient(180deg, #050b20 0%, #0b1a3d 55%, #142c5c 100%); color: #f7f1e6;
          height: clamp(660px, calc(100svh - 96px), 900px); }
        @media (max-width: 767px) { .xh { height: max(600px, min(760px, calc(100svh - 180px))); } }
        .xh-bg { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position: 50% 100%;
          opacity:0; transition: opacity .9s ease; }
        .xh-bg.is-in { opacity:1; }
        @media (max-width: 767px) { .xh-bg { object-position: 72% 100%; } }
        .xh-shade { position:absolute; inset:0; pointer-events:none;
          background: linear-gradient(90deg, rgba(5,11,32,.78) 0%, rgba(5,11,32,.45) 38%, rgba(5,11,32,0) 62%); }
        @media (max-width: 767px) { .xh-shade { background: linear-gradient(180deg, rgba(5,11,32,.25) 0%, rgba(5,11,32,.55) 18%, rgba(5,11,32,.35) 52%, rgba(5,11,32,0) 70%); } }
        .xh-mist { position:absolute; left:-20%; width:140%; top:8%; opacity:.35; mix-blend-mode:screen; pointer-events:none;
          -webkit-mask-image: radial-gradient(ellipse 50% 45% at 50% 50%, #000 30%, transparent 100%);
          mask-image: radial-gradient(ellipse 50% 45% at 50% 50%, #000 30%, transparent 100%);
          animation: xhMist 60s ease-in-out infinite alternate; }
        @keyframes xhMist { to { transform: translateX(12%); } }
        .xh-snow { position:absolute; inset:0; pointer-events:none; z-index:5; }

        .xh-sleigh { position:absolute; left:0; top:0; z-index:4; transform-origin: 0 0; opacity:0; pointer-events:none;
          will-change: transform; filter: drop-shadow(0 10px 18px rgba(0,0,0,.35)); }
        .xh-puff { position:absolute; left:0; top:0; z-index:4; width:70px; height:70px; margin:-35px 0 0 -10px; border-radius:50%;
          pointer-events:none; opacity:0; transition: opacity .3s ease;
          background: radial-gradient(circle, rgba(255,236,170,.75) 0%, rgba(255,220,140,.25) 35%, transparent 70%); }
        .xh-fx { position:absolute; inset:0; z-index:4; pointer-events:none; }
        .xh-p { position:absolute; left:0; top:0; border-radius:50%; opacity:0; will-change: transform, opacity; }
        .xh-p[data-kind="gold"] { background:#ffe39a; box-shadow: 0 0 8px 2px rgba(255,205,110,.75); }
        .xh-p[data-kind="snow"] { background:#fff; box-shadow: 0 0 6px rgba(255,255,255,.8); }

        .xh-word { position:absolute; left:50%; transform:translateX(-50%); z-index:3; pointer-events:none; aspect-ratio: 795 / 115;
          filter: drop-shadow(0 0 14px rgba(255,214,120,.5)); clip-path: inset(-30% 0 -30% 100%); }
        .xh-word { container-type: inline-size; }
        .xh-logo { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; white-space:nowrap;
          font-family: var(--font-display); font-weight: 800; font-size: 12.5cqw; line-height:1.15; letter-spacing: .02em; text-transform: uppercase; }
        .xh-logo em { font-style:normal; padding: 0 .04em;
          background: linear-gradient(180deg, #fff6d8 0%, #f3cf73 48%, #c58f2e 100%); -webkit-background-clip: text; background-clip: text; color: transparent; }
        .xh-logo i { font-style:normal; display:inline-block; width:.42em; height:.42em; margin: 0 .3em .06em 0; border-radius:50%;
          background:#ff3b3b; box-shadow: 0 0 0 .08em rgba(255,59,59,.25), 0 0 .35em #ff3b3b; animation: xhLive 1.2s ease-in-out infinite; }
        @keyframes xhLive { 50% { opacity:.35; transform: scale(.8); } }
        .xh-word.is-written { animation: xhGlow 3.5s ease-in-out infinite; }
        @keyframes xhGlow { 0%,100% { filter: drop-shadow(0 0 12px rgba(255,214,120,.4)); } 50% { filter: drop-shadow(0 0 24px rgba(255,214,120,.75)); } }

        .xh-copy h1 { font-family: var(--font-display); letter-spacing: -0.03em; color:#fbf6ec; }
        .xh-copy h1 .l1 { display:block; font-weight: 700; }
        .xh-copy h1 .l2 { display:block; font-weight: 300; color:#f3cf73; }
        .xh-btn { display:inline-flex; align-items:center; gap:8px; border-radius:999px; font-size:14px; font-weight:600;
          padding: 13px 22px; transition: transform .2s ease, box-shadow .2s ease, background .2s ease; }
        .xh-btn:active { transform: scale(.97); }
        @media (max-width: 767px) { .xh-btn { font-size: 13.5px; padding: 11px 18px; } }
        .xh-btn.gold { background: linear-gradient(180deg,#f6d98b,#d9a944); color:#2a1606; box-shadow: 0 8px 24px rgba(217,169,68,.35); }
        .xh-btn.gold:hover { box-shadow: 0 10px 30px rgba(217,169,68,.55); }
        .xh-btn.ghost { border:1px solid rgba(247,241,230,.45); color:#f7f1e6; background: rgba(5,11,32,.35); backdrop-filter: blur(4px); }
        .xh-btn.ghost:hover { background: rgba(247,241,230,.12); }
        .xh-chip { align-self:flex-start; width:fit-content; display:inline-flex; align-items:center; gap:8px; border-radius:999px; padding:6px 12px; font-size:12px;
          background: rgba(179,18,43,.85); color:#fff3d6; letter-spacing:.04em; }

        .xh-stage { position:absolute; z-index:3; }
        .xh-sack-fall { position:absolute; inset:0; transform-origin: 50% 100%; opacity:0; will-change: transform; }
        .xh-sack-fall.is-landed { animation: xhSquash .55s cubic-bezier(.3,1.6,.5,1); }
        @keyframes xhSquash { 0% { transform: scale(1.12,.84); } 55% { transform: scale(.95,1.06); } 100% { transform: none; } }
        .xh-sack-fall img { position:absolute; inset:0; width:100%; height:100%; object-fit:contain; transition: opacity .5s ease; }
        .xh-shadow { position:absolute; left:8%; right:8%; bottom:-4%; height:12%; border-radius:50%;
          background: radial-gradient(closest-side, rgba(0,0,0,.45), transparent); opacity:0; transition: opacity .4s ease; }
        .xh[data-phase="landed"] .xh-shadow, .xh[data-phase="open"] .xh-shadow { opacity:1; }
        .xh-glow { position:absolute; left:50%; width:140%; aspect-ratio:1; transform: translate(-50%,-50%) scale(.2); border-radius:50%;
          background: radial-gradient(circle, rgba(255,214,120,.75) 0%, rgba(255,180,80,.28) 35%, transparent 68%);
          opacity:0; transition: opacity .8s ease, transform 1.1s cubic-bezier(.2,1,.3,1); pointer-events:none; }
        .xh[data-phase="open"] .xh-glow { opacity:1; transform: translate(-50%,-50%) scale(1); animation: xhPulse 3s ease-in-out 1.2s infinite; }
        @keyframes xhPulse { 0%,100% { opacity:.85; } 50% { opacity:.55; } }

        .xh-bottle { position:absolute; left:50%; bottom:0; border:0; padding:0; background:none; cursor:pointer;
          transform: translate(-50%, 0) scale(.15); opacity:0;
          transition: transform .95s cubic-bezier(.2,1.25,.35,1), opacity .4s ease; }
        .xh[data-phase="open"] .xh-bottle { opacity:1; }
        .xh-bottle img { display:block; height:100%; width:auto; filter: drop-shadow(0 8px 14px rgba(0,0,0,.45)); }
        .xh-bottle .bob { display:block; height:100%; animation: xhBob 3.6s ease-in-out infinite; }
        @keyframes xhBob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
        .xh-bottle .tag { position:absolute; left:50%; top:calc(100% + 6px); transform:translate(-50%, 4px); white-space:nowrap;
          background: rgba(5,11,32,.85); border:1px solid rgba(243,207,115,.5); color:#fbf6ec; font-size:11.5px; padding:4px 9px; border-radius:999px;
          opacity:0; transition: opacity .2s ease, transform .2s ease; pointer-events:none; }
        .xh-bottle:hover .tag, .xh-bottle:focus-visible .tag { opacity:1; transform:translate(-50%, 0); }
        .xh-bottle:hover img { filter: drop-shadow(0 0 16px rgba(255,214,120,.8)) drop-shadow(0 8px 14px rgba(0,0,0,.45)); }
        .xh-hint { position:absolute; left:50%; transform:translateX(-50%); white-space:nowrap; font-size:11.5px; letter-spacing:.08em;
          color: rgba(251,246,236,.75); opacity:0; transition: opacity .6s ease 1.4s; text-transform:uppercase; }
        .xh[data-phase="open"] .xh-hint { opacity:1; }

        @media (prefers-reduced-motion: reduce) {
          .xh-mist, .xh-bottle .bob, .xh-word.is-written, .xh-glow { animation:none !important; }
          .xh-bottle { transition:none; }
          .xh-sack-fall { opacity:1; }
        }
      `}</style>

      {/* the night */}
      <picture>
        <source media="(max-width: 767px)" srcSet="/xmas/bg-mobile.webp" />
        <img
          src="/xmas/bg-desktop.webp"
          alt=""
          className={`xh-bg${bgReady ? " is-in" : ""}`}
          onLoad={() => setBgReady(true)}
          ref={(el) => {
            if (el?.complete && el.naturalWidth) setBgReady(true);
          }}
          fetchPriority="high"
          decoding="async"
        />
      </picture>
      <img src="/xmas/mist.webp" alt="" className="xh-mist" aria-hidden />
      <div className="xh-shade" aria-hidden />

      {/* SALE IS LIVE, written in the sky, with the time left */}
      <div
        ref={word}
        className={`xh-word${written ? " is-written" : ""}`}
        style={{ top: phone ? 46 : "8%", width: phone ? "min(84vw, 330px)" : "clamp(420px, 50vw, 740px)" }}
        aria-hidden
      >
        <span className="xh-logo">
          <i aria-hidden />
          <em>Sale is live</em>
        </span>
        <SaleTimer />
      </div>

      <img ref={sleigh} src="/xmas/sleigh.webp" alt="" className="xh-sleigh" decoding="async" aria-hidden />
      <span ref={sprayPuff} className="xh-puff" aria-hidden />
      <div ref={fx} className="xh-fx" aria-hidden />

      {/* the sack, and the Christmas offers that come out of it */}
      <div
        className="xh-stage"
        style={
          phone
            ? { left: "50%", bottom: 14, width: 104, height: 128, transform: "translateX(-50%)" }
            : { left: stage.x, bottom: 44, width: Math.round(Math.min(200, Math.max(130, stage.r * 0.8))), aspectRatio: "600 / 741", transform: "translateX(-50%)" }
        }
      >
        <div className="xh-glow" style={{ top: `${MOUTH * 100}%` }} aria-hidden />
        <SackOfferFan open={phase === "open"} phone={phone} onShop={() => onNavigate?.("perfumes", { size: 50 })} />
        <div ref={sackBox} className="absolute inset-0" aria-hidden>
          <span className="xh-shadow" />
          <div ref={sackFall} className="xh-sack-fall">
            <img src="/xmas/sack.webp" alt="" style={{ opacity: phase === "open" ? 0 : 1 }} />
            <img src="/xmas/sack-open.webp" alt="" style={{ opacity: phase === "open" ? 1 : 0 }} />
          </div>
        </div>
      </div>

      {/* the words, there from the first paint */}
      <div className="xh-copy relative z-[6] mx-auto h-full max-w-[1440px] px-5 sm:px-10 lg:px-14">
        <div
          className={phone ? "pt-[146px]" : "flex h-full w-[46%] max-w-[560px] flex-col justify-center pt-[13%]"}
        >
          <span className="xh-chip">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#f4c542" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7" />
            </svg>
            The SENTIRE Christmas edit
          </span>
          <h1 className="mt-3 text-[30px] leading-[1.05] sm:mt-4 sm:text-[clamp(40px,4.6vw,70px)]">
            <span className="l1">Gift a scent</span>
            <span className="l2">they'll never forget.</span>
          </h1>
          <p className="mt-3 max-w-[440px] text-[14px] leading-snug text-[#e8e1d2] sm:mt-4 sm:text-[16.5px] sm:leading-relaxed">
            Eleven extraits de parfum with 35%+ perfume oil, from ₹{lowest.toLocaleString("en-IN")}. Santa has
            packed them all in one sack.
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5 sm:mt-7 sm:gap-3">
            <button type="button" className="xh-btn gold" onClick={() => onNavigate?.("perfumes")}>
              {phone ? "Shop gifts" : "Shop Christmas gifts"} <span aria-hidden>→</span>
            </button>
            <button type="button" className="xh-btn ghost" onClick={openSanta}>
              {phone ? "Ask Santa" : "Ask Santa for a gift idea"}
            </button>
          </div>
        </div>
      </div>

      <canvas ref={snow} className="xh-snow" aria-hidden />
    </section>
  );
}

/** The Christmas offers: they fly out of the open sack one by one and fan out above it. */
const SACK_OFFERS = [
  ["Any 3 × 50 ml", "₹2,999"],
  ["Any 2 × 50 ml", "₹2,199"],
  ["Buy 2 luxe 50 ml", "Discovery Set free"],
  ["With every 50 ml", "10 ml free"],
];
function SackOfferFan({ open, phone, onShop }: { open: boolean; phone: boolean; onShop: () => void }) {
  // where each tag settles, from the sack's mouth (px) and its tilt
  const spots = phone
    ? [[-80, -118, -5], [80, -118, 5], [-86, -62, -3], [86, -62, 3]]
    : [[-250, -70, -9], [-100, -155, -3], [100, -155, 3], [250, -70, 9]];
  return (
    <div className="xh-of" style={{ top: `${MOUTH * 100}%` }}>
      <style>{`
        .xh-of { position:absolute; left:50%; width:0; height:0; z-index:4; }
        .xh-of-tag { position:absolute; left:0; top:0; display:flex; flex-direction:column; align-items:center; gap:2px; white-space:nowrap;
          padding: 10px 16px 11px; border-radius: 12px; color:#1a1206; text-align:center; cursor:pointer; border:1px solid #fff2b8;
          background: linear-gradient(160deg, #fff6cf, #f1cf74 55%, #c99a3c);
          box-shadow: 0 12px 26px rgba(0,0,0,.45), 0 0 26px rgba(255,200,90,.45);
          transform: translate(-50%, -50%) scale(.3); opacity:0;
          transition: transform .9s cubic-bezier(.2,1.25,.35,1), opacity .35s ease; }
        .xh-of-tag::before { content:''; position:absolute; top:-7px; left:50%; width:10px; height:10px; transform:translateX(-50%);
          border-radius:50%; border:2px solid #7d0f1f; background:#fff6cf; }
        .xh-of-tag small { font-size: 10.5px; letter-spacing:.1em; text-transform:uppercase; font-weight:700; opacity:.75; }
        .xh-of-tag b { font-family: var(--font-display); font-size: 21px; letter-spacing:-.02em; line-height:1.05; color:#7d0f1f; }
        .xh-of-tag .sw { display:flex; flex-direction:column; align-items:center; gap:2px; animation: xhOfSwing 3.2s ease-in-out infinite; }
        .xh-of-tag:hover { filter: brightness(1.06); box-shadow: 0 14px 30px rgba(0,0,0,.5), 0 0 36px rgba(255,210,110,.8); }
        @media (max-width: 767px) { .xh-of-tag { padding: 7px 10px 8px; } .xh-of-tag small { font-size: 8.5px; } .xh-of-tag b { font-size: 14px; } }
        @keyframes xhOfSwing { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
        @media (prefers-reduced-motion: reduce) { .xh-of-tag { transition:none; } .xh-of-tag .sw { animation:none; } }
      `}</style>
      {SACK_OFFERS.map(([a, b], i) => {
        const [x, y, r] = spots[i];
        return (
          <button
            key={b}
            type="button"
            className="xh-of-tag"
            onClick={onShop}
            aria-label={`${a}: ${b}`}
            tabIndex={open ? 0 : -1}
            style={{
              opacity: open ? 1 : 0,
              transform: open ? `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) rotate(${r}deg)` : undefined,
              transitionDelay: open ? `${0.25 + i * 0.35}s` : "0s",
            }}
          >
            <span className="sw" style={{ animationDelay: `${i * 0.4}s` }}>
              <small>{a}</small>
              <b>{b}</b>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Time left in the Christmas sale (ends 6 Jan, 23:59 India time). */
function saleEnd(now = new Date()) {
  const y = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
  return Date.UTC(y, 0, 6, 18, 29, 59); // 23:59:59 IST
}
function SaleTimer() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const left = Math.max(0, saleEnd() - now);
  const d = Math.floor(left / 864e5);
  const h = Math.floor((left / 36e5) % 24);
  const m = Math.floor((left / 6e4) % 60);
  const sec = Math.floor((left / 1e3) % 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <span className="xh-timer" role="timer" aria-label={`Sale ends in ${d} days ${h} hours ${m} minutes`}>
      <style>{`
        .xh-timer { position:absolute; left:50%; top:calc(100% + 12px); transform:translateX(-50%); display:flex; align-items:center; gap:8px;
          white-space:nowrap; color:#fbf6ec; font-family: var(--font-sans); }
        .xh-timer .lbl { font-size:11px; letter-spacing:.16em; text-transform:uppercase; color:#f5d68a; font-weight:700; margin-right:2px; }
        .xh-timer .u { display:flex; flex-direction:column; align-items:center; min-width:44px; padding:5px 6px 4px; border-radius:8px;
          background: rgba(125,15,31,.85); border:1px solid rgba(245,214,138,.55); box-shadow: 0 6px 16px rgba(0,0,0,.35); }
        .xh-timer .u b { font-family: var(--font-display); font-size:20px; line-height:1; font-variant-numeric: tabular-nums; }
        .xh-timer .u small { font-size:8.5px; letter-spacing:.12em; text-transform:uppercase; opacity:.75; margin-top:2px; }
        .xh-timer .c { color:#f5d68a; font-weight:800; }
        @media (max-width: 767px) {
          .xh-timer { top: calc(100% + 6px); gap:5px; }
          .xh-timer .lbl { font-size:9px; letter-spacing:.1em; }
          .xh-timer .u { min-width:34px; padding:3px 4px; border-radius:6px; }
          .xh-timer .u b { font-size:15px; } .xh-timer .u small { font-size:7px; }
        }
      `}</style>
      <span className="lbl">Ends in</span>
      <span className="u"><b>{d}</b><small>days</small></span>
      <span className="c">:</span>
      <span className="u"><b>{pad(h)}</b><small>hrs</small></span>
      <span className="c">:</span>
      <span className="u"><b>{pad(m)}</b><small>min</small></span>
      <span className="c">:</span>
      <span className="u"><b>{pad(sec)}</b><small>sec</small></span>
    </span>
  );
}
