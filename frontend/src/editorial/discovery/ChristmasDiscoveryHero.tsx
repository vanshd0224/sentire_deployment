import { useEffect, useMemo, useRef, useState } from "react";
import { DISCOVERY_FRAGRANCES } from "./data";
import { usePrefersReducedMotion } from "../motion";

/**
 * Discovery Set, Christmas: Santa's cottage on a snowy night. The door lights
 * up, Santa walks out with the Discovery box leaving footprints, stops at the
 * bare tree, and the six vials fly out of the box one by one onto its
 * branches; each lights the tree in its own colour, then the star comes on
 * and Santa says hello. Tap a vial to read it. The words and the button are
 * there from the first paint; the scene plays once it is on screen.
 */

const D = "/xmas/disc";
// the cottage door in each background (image pixels): centre, top, bottom, step
const DOOR = {
  desktop: { img: [1920, 1080], cx: 550, top: 458, bottom: 800, w: 140, step: 842 },
  mobile: { img: [1080, 1920], cx: 330, top: 1148, bottom: 1395, w: 102, step: 1458 },
} as const;
const SANTA_AR = { walk: 515 / 900, front: 453 / 900 };
const TREE_AR = 768 / 1200;
// where each vial hangs, as a share of the tree picture
const HANG = [
  [0.5, 0.27],
  [0.37, 0.42],
  [0.64, 0.45],
  [0.3, 0.6],
  [0.56, 0.62],
  [0.73, 0.69],
];
const LIGHT_COLOURS = ["#ffd27a", "#ff6b6b", "#8be08b", "#fff3d6", "#ffb347", "#c9a7ff"];

type Geo = {
  W: number;
  H: number;
  phone: boolean;
  door: { x: number; top: number; bottom: number; w: number; step: number };
  s0: number; // Santa's height at the door
  s1: number; // ... and at the tree
  end: { x: number; y: number };
  tree: { x: number; y: number; w: number; h: number };
};

const title = (n: string) => n.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

export default function ChristmasDiscoveryHero({
  onAdd,
  added,
  onExplore,
  price,
}: {
  onAdd: () => void;
  added: boolean;
  onExplore: () => void;
  price: number;
}) {
  const reduce = usePrefersReducedMotion();
  const section = useRef<HTMLElement | null>(null);
  const santa = useRef<HTMLImageElement | null>(null);
  const prints = useRef<HTMLDivElement | null>(null);
  const flyLayer = useRef<HTMLDivElement | null>(null);
  const timers = useRef<number[]>([]);
  const anims = useRef<Animation[]>([]);

  const [geo, setGeo] = useState<Geo | null>(null);
  const [run, setRun] = useState(0); // bumps to replay
  const [doorOpen, setDoorOpen] = useState(false);
  const [santaPose, setSantaPose] = useState<"hidden" | "walk" | "front">("hidden");
  const [hung, setHung] = useState<number>(0); // vials on the tree
  const [tag, setTag] = useState<number | null>(null); // name shown beside a vial
  const [star, setStar] = useState(false);
  const [bubble, setBubble] = useState(false);
  const [done, setDone] = useState(false);
  const [boxGlow, setBoxGlow] = useState(false);

  const vials = DISCOVERY_FRAGRANCES.slice(0, 6).map((f) => ({
    id: f.id,
    name: title(f.name),
    notes: f.topNotes,
    colour: f.colorHex,
  }));

  const lights = useMemo(() => {
    // fixed little lights inside the tree's silhouette, each tied to a vial
    const out: { x: number; y: number; g: number; c: string; d: number }[] = [];
    let seed = 7;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 34; i++) {
      const y = 0.14 + 0.7 * (i / 33) + (rnd() - 0.5) * 0.03;
      const half = Math.max(0.05, ((y - 0.03) / 0.83) * 0.42);
      out.push({ x: 0.5 + (rnd() * 2 - 1) * half, y, g: i % 6, c: LIGHT_COLOURS[i % LIGHT_COLOURS.length], d: rnd() * 2 });
    }
    return out;
  }, []);

  // the other poses, ready before they are needed
  useEffect(() => {
    ["santa-walk-2", "santa-front"].forEach((n) => {
      const i = new Image();
      i.src = `${D}/${n}.webp`;
    });
  }, []);

  // ── layout: where the door, the tree and Santa's stop are on this screen
  useEffect(() => {
    const sec = section.current;
    if (!sec) return;
    const measure = () => {
      const W = sec.clientWidth;
      const H = sec.clientHeight;
      const phone = W < 768;
      const d = phone ? DOOR.mobile : DOOR.desktop;
      const [iw, ih] = d.img;
      const scale = Math.max(W / iw, H / ih);
      const offX = (W - iw * scale) / 2;
      const offY = H - ih * scale; // the picture sits on the bottom edge
      const door = {
        x: offX + d.cx * scale,
        top: offY + d.top * scale,
        bottom: offY + d.bottom * scale,
        w: d.w * scale,
        step: offY + d.step * scale,
      };
      const doorH = (d.bottom - d.top) * scale;
      const s0 = doorH * 1.02;
      const treeH = phone ? H * 0.46 : H * 0.68;
      const treeW = treeH * TREE_AR;
      const treeX = phone ? W * 0.76 - treeW / 2 : W * 0.83 - treeW / 2;
      const treeY = H - (phone ? H * 0.035 : H * 0.04) - treeH;
      const s1 = Math.min(s0 * 1.25, treeH * 0.62);
      const end = { x: treeX - s1 * SANTA_AR.front * 0.2, y: phone ? H * 0.965 : H * 0.95 };
      setGeo({ W, H, phone, door, s0, s1, end, tree: { x: treeX, y: treeY, w: treeW, h: treeH } });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(sec);
    return () => ro.disconnect();
  }, []);

  // ── the scene
  useEffect(() => {
    const sec = section.current;
    const s = santa.current;
    if (!sec || !s || !geo) return;
    const clear = () => {
      timers.current.forEach((t) => clearTimeout(t));
      timers.current = [];
      anims.current.forEach((a) => a.cancel());
      anims.current = [];
    };
    const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms));

    const finalFrame = () => {
      clear();
      setDoorOpen(true);
      setSantaPose("front");
      setHung(6);
      setStar(true);
      setDone(true);
      setBubble(false);
    };
    if (reduce) {
      finalFrame();
      return clear;
    }

    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      clear();
      setDoorOpen(false);
      setSantaPose("hidden");
      setHung(0);
      setStar(false);
      setBubble(false);
      setDone(false);
      setTag(null);
      if (prints.current) prints.current.innerHTML = "";

      const { door, s0, s1, end } = geo;
      const walkMs = geo.phone ? 2600 : 3200;
      // a gentle curve along the path, getting nearer the camera
      const P0 = { x: door.x, y: door.step };
      const P2 = end;
      const P1 = { x: (P0.x + P2.x) / 2, y: Math.max(P0.y, P2.y) + (geo.phone ? 18 : 40) };
      const at = (u: number) => ({
        x: (1 - u) * (1 - u) * P0.x + 2 * (1 - u) * u * P1.x + u * u * P2.x,
        y: (1 - u) * (1 - u) * P0.y + 2 * (1 - u) * u * P1.y + u * u * P2.y,
        h: s0 + (s1 - s0) * u,
      });

      later(500, () => setDoorOpen(true));
      later(1100, () => {
        setSantaPose("walk");
        const frames: Keyframe[] = [];
        const N = 24;
        for (let i = 0; i <= N; i++) {
          const u = i / N;
          const p = at(u);
          const bob = i % 2 ? -4 : 0;
          const k = p.h / s1;
          frames.push({
            transform: `translate(${p.x - (s1 * SANTA_AR.walk) / 2}px, ${p.y - s1 + bob}px) scale(${k})`,
            opacity: i === 0 ? 0 : 1,
          });
        }
        const a = s.animate(frames, { duration: walkMs, easing: "linear", fill: "forwards" });
        anims.current.push(a);
        // swap the two walking frames, and leave footprints
        let f = 0;
        const step = geo.phone ? 220 : 260;
        const tick = window.setInterval(() => {
          f++;
          s.src = `${D}/santa-walk-${(f % 2) + 1}.webp`;
          const u = Math.min(1, (a.currentTime as number) / walkMs);
          const p = at(u);
          if (prints.current && u > 0.05 && u < 0.98) {
            const fp = document.createElement("span");
            fp.className = "dh-print";
            const side = f % 2 ? 1 : -1;
            fp.style.left = `${p.x + side * p.h * 0.06}px`;
            fp.style.top = `${p.y - 3}px`;
            fp.style.width = `${Math.max(6, p.h * 0.07)}px`;
            fp.style.height = `${Math.max(3, p.h * 0.025)}px`;
            prints.current.appendChild(fp);
          }
        }, step);
        a.onfinish = () => {
          clearInterval(tick);
          setSantaPose("front");
          // hand over to the standing pose once it has rendered in place
          later(40, () => a.cancel());
        };
        timers.current.push(tick as unknown as number);
      });

      // the vials, one by one, from the box to the tree
      const t0 = 1100 + walkMs + 500;
      later(t0 - 200, () => setBoxGlow(true));
      HANG.forEach(([hx, hy], i) => {
        later(t0 + i * 620, () => {
          const layer = flyLayer.current;
          if (!layer) return;
          const vh = geo.tree.h * (geo.phone ? 0.16 : 0.155);
          const vw = vh * (24 / 110);
          const from = { x: end.x, y: end.y - s1 * 0.64 };
          const to = { x: geo.tree.x + hx * geo.tree.w, y: geo.tree.y + hy * geo.tree.h };
          const ctrl = { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - vh * 1.4 };
          const el = document.createElement("div");
          el.className = "dh-fly";
          el.style.width = `${vw}px`;
          el.style.height = `${vh}px`;
          el.innerHTML = vialSvg(vials[i].name, vials[i].colour);
          layer.appendChild(el);
          const frames: Keyframe[] = [];
          for (let k = 0; k <= 14; k++) {
            const u = k / 14;
            const x = (1 - u) * (1 - u) * from.x + 2 * (1 - u) * u * ctrl.x + u * u * to.x;
            const y = (1 - u) * (1 - u) * from.y + 2 * (1 - u) * u * ctrl.y + u * u * to.y;
            frames.push({ transform: `translate(${x - vw / 2}px, ${y}px) rotate(${(1 - u) * 340}deg) scale(${0.5 + u * 0.5})` });
          }
          const a = el.animate(frames, { duration: 720, easing: "cubic-bezier(.3,.1,.3,1)" });
          anims.current.push(a);
          a.onfinish = () => {
            el.remove();
            setHung(i + 1);
            setTag(i);
          };
        });
      });
      const tEnd = t0 + 6 * 620 + 500;
      later(tEnd - 300, () => {
        setBoxGlow(false);
        setTag(null);
      });
      later(tEnd, () => {
        setStar(true);
        setBubble(true);
      });
      later(tEnd + 3800, () => setBubble(false));
      later(tEnd + 400, () => setDone(true));
    };

    // play once the pictures are in and the hero is on screen
    const ready = () => s.complete && s.naturalWidth > 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        const go = () => (ready() ? start() : timers.current.push(window.setTimeout(go, 150)));
        go();
      },
      { threshold: 0.3 },
    );
    io.observe(sec);
    return () => {
      io.disconnect();
      clear();
    };
  }, [geo?.W, geo?.H, reduce, run]); // eslint-disable-line react-hooks/exhaustive-deps

  const g = geo;
  const vialH = g ? g.tree.h * (g.phone ? 0.16 : 0.155) : 0;
  const santaW = g ? g.s1 * (santaPose === "front" ? SANTA_AR.front : SANTA_AR.walk) : 0;

  return (
    <section ref={section} className="dh on-dark relative w-full overflow-hidden" aria-label="The SENTIRE Discovery Set, Christmas">
      <style>{`
        .dh { height: clamp(660px, calc(100svh - 96px), 900px); background: linear-gradient(180deg,#071230,#0d1d45 60%,#1b2f5e); color:#f7f1e6; }
        @media (max-width: 767px) { .dh { height: max(620px, min(780px, calc(100svh - 170px))); } }
        .dh-bg { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position: 50% 100%; }
        .dh-shade { position:absolute; inset:0; pointer-events:none;
          background: linear-gradient(270deg, rgba(5,11,32,0) 0%, rgba(5,11,32,0) 20%, rgba(5,11,32,.45) 55%, rgba(5,11,32,0) 80%); }
        @media (max-width: 767px) { .dh-shade { background: linear-gradient(180deg, rgba(5,11,32,.55) 0%, rgba(5,11,32,.3) 40%, rgba(5,11,32,0) 60%); } }
        .dh-door { position:absolute; pointer-events:none; border-radius: 40% 40% 4px 4px / 22% 22% 4px 4px; opacity:0;
          background: radial-gradient(ellipse at 50% 70%, rgba(255,226,150,.95), rgba(255,180,80,.75) 45%, rgba(255,150,60,.25) 75%, transparent);
          mix-blend-mode: screen; transition: opacity .9s ease; }
        .dh-door.on { opacity:1; }
        .dh-spill { position:absolute; pointer-events:none; border-radius:50%; opacity:0; transition: opacity 1.2s ease;
          background: radial-gradient(ellipse, rgba(255,205,120,.55), transparent 70%); mix-blend-mode: screen; }
        .dh-spill.on { opacity:1; }
        .dh-print { position:absolute; border-radius:50%; background: rgba(70,85,120,.45); transform: translate(-50%,-50%);
          animation: dhFade 9s ease forwards; pointer-events:none; }
        @keyframes dhFade { 0% { opacity:.9; } 70% { opacity:.6; } 100% { opacity:0; } }
        .dh-santa { position:absolute; left:0; top:0; transform-origin: 50% 100%; pointer-events:none; opacity:0;
          filter: drop-shadow(0 10px 12px rgba(0,0,0,.35)); }
        .dh-santa.front { opacity:1; transition: opacity .2s; }
        .dh-santa.front.bounce { animation: dhWave 2.4s ease-in-out infinite; }
        @keyframes dhWave { 0%,100% { translate: 0 0; } 50% { translate: 0 -4px; } }
        .dh-tree { position:absolute; pointer-events:none; }
        .dh-tree img { width:100%; height:100%; filter: drop-shadow(0 14px 18px rgba(0,0,0,.35)); }
        .dh-light { position:absolute; width:7px; height:7px; margin:-3.5px 0 0 -3.5px; border-radius:50%; opacity:0; transition: opacity .5s ease; }
        .dh-light.on { opacity:1; animation: dhTw 2.2s ease-in-out infinite; }
        @keyframes dhTw { 0%,100% { opacity:1; } 50% { opacity:.45; } }
        .dh-star { position:absolute; left:50%; top:-2.5%; width:13%; transform: translate(-50%,-50%) scale(.6); opacity:.35; transition: transform .8s cubic-bezier(.3,1.6,.5,1), opacity .5s, filter .5s; }
        .dh-star.on { opacity:1; transform: translate(-50%,-50%) scale(1); filter: drop-shadow(0 0 14px rgba(255,214,120,.95)); }
        .dh-vial { position:absolute; transform-origin: 50% 0; cursor:pointer; background:none; border:0; padding:0; opacity:0; }
        .dh-vial.on { opacity:1; animation: dhSwing 3.4s ease-in-out infinite; }
        .dh-vial.on.pop { animation: dhLand .6s cubic-bezier(.3,1.6,.5,1), dhSwing 3.4s ease-in-out .6s infinite; }
        @keyframes dhSwing { 0%,100% { transform: rotate(5deg); } 50% { transform: rotate(-5deg); } }
        @keyframes dhLand { from { transform: scale(1.35); filter: drop-shadow(0 0 16px #fff3c4); } to { transform: none; } }
        .dh-vial svg { width:100%; height:100%; filter: drop-shadow(0 4px 5px rgba(0,0,0,.45)); }
        .dh-burst { position:absolute; left:50%; top:55%; width:300%; aspect-ratio:1; transform: translate(-50%,-50%); border-radius:50%;
          opacity:0; pointer-events:none; }
        .dh-vial.pop .dh-burst { animation: dhBurst 1s ease-out; }
        @keyframes dhBurst { 0% { opacity:.9; transform: translate(-50%,-50%) scale(.3); } 100% { opacity:0; transform: translate(-50%,-50%) scale(1.4); } }
        .dh-tag { position:absolute; left:calc(100% + 6px); top:35%; white-space:nowrap; pointer-events:none;
          background: rgba(5,11,32,.85); border:1px solid rgba(243,207,115,.6); color:#fbf6ec; font-size:11.5px; padding:4px 9px; border-radius:999px;
          animation: dhTag .35s ease; }
        .dh-tag small { display:block; color:#d9cfb8; font-size:10px; margin-top:1px; }
        @keyframes dhTag { from { opacity:0; transform: translateX(-4px); } to { opacity:1; transform:none; } }
        .dh-fly { position:absolute; left:0; top:0; pointer-events:none; z-index:6; }
        .dh-fly svg { width:100%; height:100%; }
        .dh-boxglow { position:absolute; width:140px; height:140px; margin:-70px 0 0 -70px; border-radius:50%; pointer-events:none; opacity:0;
          background: radial-gradient(circle, rgba(255,220,140,.85), rgba(255,190,90,.25) 45%, transparent 70%); transition: opacity .5s ease; mix-blend-mode: screen; }
        .dh-boxglow.on { opacity:1; }
        .dh-bubble { position:absolute; transform: translate(-100%, -100%); background:#fff; color:#1a1a1a; border:1.5px solid #d9b45a;
          border-radius:16px 16px 4px 16px; padding:8px 12px; font-size:13px; white-space:nowrap; box-shadow:0 10px 24px rgba(0,0,0,.25);
          animation: dhTag .4s ease; pointer-events:none; }
        .dh-bubble b { color:#b3122b; }
        .dh-copy h1 { font-family: var(--font-display) !important; letter-spacing:-0.03em !important; color:#fbf6ec; text-transform:none !important; }
        .dh-copy h1 .l1 { display:block; font-weight:700; }
        .dh-copy h1 .l2 { display:block; font-weight:300; color:#f3cf73; }
        .dh-btn { display:inline-flex; align-items:center; gap:8px; border-radius:999px; font-size:14px; font-weight:600; padding:12px 20px; transition: transform .2s, box-shadow .2s, background .2s; }
        .dh-btn:active { transform: scale(.97); }
        .dh-btn.gold { background: linear-gradient(180deg,#f6d98b,#d9a944); color:#2a1606; box-shadow: 0 8px 24px rgba(217,169,68,.35); }
        .dh-btn.ghost { border:1px solid rgba(247,241,230,.45); color:#f7f1e6; background: rgba(5,11,32,.35); backdrop-filter: blur(4px); }
        .dh-chip { display:inline-flex; width:fit-content; align-items:center; gap:8px; border-radius:999px; padding:6px 12px; font-size:12px; background: rgba(179,18,43,.85); color:#fff3d6; }
        .dh-replay { position:absolute; z-index:7; right:14px; bottom:14px; font-size:12px; color:#f7f1e6; background: rgba(5,11,32,.55);
          border:1px solid rgba(247,241,230,.35); border-radius:999px; padding:6px 12px; backdrop-filter: blur(4px); }
        @media (max-width: 767px) { .dh-btn { font-size:13.5px; padding:11px 17px; } .dh-replay { bottom: 10px; right: 10px; } }
        @media (prefers-reduced-motion: reduce) { .dh-vial.on, .dh-light.on, .dh-santa.front.bounce { animation:none !important; } }
      `}</style>

      <picture>
        <source media="(max-width: 767px)" srcSet={`${D}/bg-mobile.webp`} />
        <img src={`${D}/bg-desktop.webp`} alt="" className="dh-bg" fetchPriority="high" decoding="async" />
      </picture>
      <div className="dh-shade" aria-hidden />

      {g && (
        <>
          <div
            className={`dh-door${doorOpen ? " on" : ""}`}
            style={{ left: g.door.x - g.door.w / 2, top: g.door.top, width: g.door.w, height: g.door.bottom - g.door.top }}
            aria-hidden
          />
          <div
            className={`dh-spill${doorOpen ? " on" : ""}`}
            style={{ left: g.door.x - g.door.w * 1.6, top: g.door.step - g.door.w * 0.4, width: g.door.w * 3.2, height: g.door.w * 0.9 }}
            aria-hidden
          />
        </>
      )}
      <div ref={prints} className="absolute inset-0 pointer-events-none" aria-hidden />

      {g && (
        <div className="dh-tree" style={{ left: g.tree.x, top: g.tree.y, width: g.tree.w, height: g.tree.h }}>
          <img src={`${D}/tree.webp`} alt="" decoding="async" />
          {lights.map((l, i) => (
            <span
              key={i}
              className={`dh-light${star || hung > l.g ? " on" : ""}`}
              style={{
                left: `${l.x * 100}%`,
                top: `${l.y * 100}%`,
                background: l.c,
                boxShadow: `0 0 8px 2px ${l.c}`,
                animationDelay: `${l.d}s`,
              }}
            />
          ))}
          <svg className={`dh-star${star ? " on" : ""}`} viewBox="0 0 40 40" aria-hidden>
            <path d="M20 2l5.2 11.6 12.6 1.3-9.5 8.4 2.8 12.4L20 29.3 8.9 35.7l2.8-12.4-9.5-8.4 12.6-1.3z" fill="url(#dhStar)" stroke="#fff3c4" strokeWidth="1" />
            <defs>
              <linearGradient id="dhStar" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#fff6d8" />
                <stop offset="1" stopColor="#d9a944" />
              </linearGradient>
            </defs>
          </svg>
          {vials.map((v, i) => (
            <button
              key={v.id}
              type="button"
              className={`dh-vial${hung > i ? " on" : ""}${hung === i + 1 && !done ? " pop" : ""}`}
              style={{
                left: `calc(${HANG[i][0] * 100}% - ${(vialH * 24) / 110 / 2}px)`,
                top: `${HANG[i][1] * 100}%`,
                width: (vialH * 24) / 110,
                height: vialH,
                animationDelay: hung === i + 1 && !done ? undefined : `${-i * 0.5}s`,
              }}
              aria-label={`${v.name}: ${v.notes}`}
              onClick={() => setTag(tag === i ? null : i)}
            >
              <span className="dh-burst" style={{ background: `radial-gradient(circle, ${v.colour}cc, transparent 65%)` }} />
              <span dangerouslySetInnerHTML={{ __html: vialSvg(v.name, v.colour) }} style={{ display: "block", width: "100%", height: "100%" }} />
              {tag === i && (
                <span className="dh-tag">
                  {v.name}
                  {done && <small>{v.notes}</small>}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {g && (
        <img
          ref={santa}
          src={santaPose === "front" ? `${D}/santa-front.webp` : `${D}/santa-walk-1.webp`}
          alt=""
          className={`dh-santa${santaPose === "front" ? " front" : ""}${done ? " bounce" : ""}`}
          style={{
            height: g.s1,
            width: santaW,
            ...(santaPose === "front"
              ? { transform: `translate(${g.end.x - santaW / 2}px, ${g.end.y - g.s1}px)` }
              : {}),
          }}
          aria-hidden
        />
      )}
      {g && (
        <span
          className={`dh-boxglow${boxGlow ? " on" : ""}`}
          style={{ left: g.end.x, top: g.end.y - g.s1 * 0.64 }}
          aria-hidden
        />
      )}
      {g && bubble && (
        <span className="dh-bubble" style={{ left: g.end.x - g.s1 * 0.12, top: g.end.y - g.s1 * 0.98 }}>
          <b>Ho ho ho!</b> 6 scents, one gift 🎁
        </span>
      )}
      <div ref={flyLayer} className="absolute inset-0 pointer-events-none" aria-hidden />

      {/* words, there from the first paint */}
      <div className="dh-copy relative z-[5] mx-auto h-full max-w-[1440px] px-5 sm:px-10 lg:px-14">
        <div className={g?.phone ? "pt-11" : "ml-auto mr-[24%] max-w-[470px] pt-[3.5%]"}>
          <span className="dh-chip">The SENTIRE Christmas edit</span>
          <h1 className="mt-3 text-[30px] leading-[1.05] sm:mt-4 sm:text-[clamp(40px,4.2vw,64px)]">
            <span className="l1">Six scents.</span>
            <span className="l2">One perfect gift.</span>
          </h1>
          <p className="mt-3 max-w-[420px] text-[14px] leading-snug text-[#e8e1d2] sm:mt-4 sm:text-[16px] sm:leading-relaxed">
            Six 6 ml extraits de parfum in one box: Santa's favourite Secret Santa gift.
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5 sm:mt-6 sm:gap-3">
            <button type="button" className="dh-btn gold" onClick={onAdd}>
              {added ? "Added to bag ✓" : `Add to bag · ₹${price}`}
            </button>
            <button type="button" className="dh-btn ghost" onClick={onExplore}>
              See all six
            </button>
          </div>
        </div>
      </div>

      {done && !reduce && (
        <button type="button" className="dh-replay" onClick={() => setRun((n) => n + 1)}>
          ↻ Watch again
        </button>
      )}
    </section>
  );
}

/** A SENTIRE travel vial: black ribbed cap, lilac label, the liquid in its colour. */
export function vialSvg(name: string, colour: string) {
  const safe = name.replace(/[<>&"]/g, "");
  return `<svg viewBox="0 0 24 110" aria-hidden="true">
    <path d="M12 1 C7 1 7 9 12 9 C17 9 17 1 12 1" fill="none" stroke="#d9b45a" stroke-width="1.4"/>
    <rect x="5" y="9" width="14" height="30" rx="2" fill="#141414"/>
    <path d="M7 12v24M9.5 12v24M12 12v24M14.5 12v24M17 12v24" stroke="#2c2c2c" stroke-width=".8"/>
    <rect x="5.5" y="38" width="13" height="4" fill="#9a9a9a"/>
    <rect x="5" y="42" width="14" height="66" rx="3" fill="${colour}" opacity=".55"/>
    <rect x="5" y="42" width="14" height="66" rx="3" fill="url(#g)" opacity=".5"/>
    <rect x="5.5" y="52" width="13" height="50" rx="1" fill="#b9b2e8"/>
    <text x="12" y="57.5" font-size="3.6" text-anchor="middle" fill="#2a2440" font-family="Georgia,serif" letter-spacing=".2">SENTIRE</text>
    <text x="12" y="98" font-size="5" fill="#2a2440" font-family="Arial,sans-serif" transform="rotate(-90 12 98)" dx="0" dy="1.6">${safe.toLowerCase()}</text>
    <rect x="6.3" y="43" width="2" height="62" rx="1" fill="#fff" opacity=".35"/>
    <defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient></defs>
  </svg>`;
}
