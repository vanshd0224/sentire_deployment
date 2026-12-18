import { useEffect, useMemo, useRef, useState } from "react";
import { ALL_PERFUMES, type PerfumeProduct } from "../../data/perfumes";
import { usePrefersReducedMotion } from "../motion";
import PriceCrash, { CrashTape, type CrashBox, type CrashHandle } from "./PriceCrash";
import type { PageName } from "../../types/appTypes";
import type { PerfumeFilterOptions } from "../../components/Navbar";

/**
 * Christmas hero: night over a snowy Hawa Mahal. Santa's sleigh crosses the
 * sky; the perfume he sprays writes PRICES CRASH and he drops a velvet sack
 * in the snow. Then a trading chart climbs, crashes, and its red arrow hits:
 * CRASH comes apart, the sack bursts open and the offers fly out.
 *
 * The words and the night are there from the first paint; the scene plays
 * once the pictures are in, only while it is on screen. Reduced motion shows the last frame.
 *
 * Every move is planned once and handed to the browser as Web Animations on
 * transform and opacity, so the GPU plays it: no frame loop, no canvas.
 */

const SLEIGH_AR = 482 / 1600; // height / width of /xmas/sleigh.webp
const NOZZLE = { x: 0.683, y: 0.05 }; // the bottle Santa holds up
const REAR = { x: 0.9, y: 0.5 }; // where the sack leaves the sleigh
const MOUTH = 0.13; // the sack's opening, from its top, as a share of its height

// left to right; Purple Oud, the exclusive, in the middle
const FAN_IDS = ["calantha", "deep-crush", "mirai", "midnight", "herrlich", "purple-oud", "0809", "rich", "seductive", "personna", "white-oud"];

export default function ChristmasHero({
  onNavigate,
}: {
  onNavigate?: (page: PageName, filters?: PerfumeFilterOptions) => void;
  onSelectProduct?: (p: PerfumeProduct) => void;
}) {
  const reduce = usePrefersReducedMotion();
  const section = useRef<HTMLElement | null>(null);
  const sleigh = useRef<HTMLDivElement | null>(null);
  const word = useRef<HTMLDivElement | null>(null);
  const sackBox = useRef<HTMLDivElement | null>(null);
  const sackFall = useRef<HTMLDivElement | null>(null);
  const wordIn = useRef<HTMLSpanElement | null>(null);
  const spray = useRef<HTMLSpanElement | null>(null);
  const thump = useRef<HTMLSpanElement | null>(null);
  const crash = useRef<CrashHandle | null>(null);
  const flash = useRef<HTMLDivElement | null>(null);
  const [box, setBox] = useState<CrashBox | null>(null);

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
      const H = Math.min(900, Math.max(660, window.innerHeight - 116));
      const logoBottom = H * 0.08 + Math.min(740, Math.max(420, w * 0.5)) * (115 / 795);
      for (let k = 0; k < 2; k++) {
        const sackH = Math.min(200, Math.max(130, r * 0.8)) * (741 / 600);
        const mouth = H - 58 - sackH * (1 - 0.13);
        r = Math.max(110, Math.min(r, (mouth - logoBottom - 14) / 1.2));
      }
      setStage({ x: textRight + 12 + room / 2, r, h: Math.round(r * 0.5) });
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  // the chart runs in the room the words leave: measured, again when they move
  useEffect(() => {
    const sec = section.current;
    if (!sec) return;
    const fit = () => {
      const o = sec.getBoundingClientRect();
      const rect = (q: string) => {
        const b = sec.querySelector(q)!.getBoundingClientRect();
        return { left: b.left - o.left, right: b.right - o.left, top: b.top - o.top, bottom: b.bottom - o.top };
      };
      const isPhone = o.width < 768;
      const sign = rect(".xh-sign");
      const stageBox = rect(".xh-stage");
      const mx = (stageBox.left + stageBox.right) / 2;
      const my = stageBox.top + (stageBox.bottom - stageBox.top) * MOUTH;
      const h1 = rect(".xh-copy h1 .l2 span");
      setBox({
        W: Math.round(o.width),
        H: Math.round(o.height),
        phone: isPhone,
        word: { left: sign.left, top: sign.top, bottom: sign.bottom },
        timer: rect(".xh-timer"),
        copy: { top: rect(isPhone ? ".xh-copy h1" : ".xh-chip").top, right: Math.max(h1.right, rect(".xh-copy .xh-btn:last-child").right) },
        tip: isPhone ? { x: mx + phoneTag(o.width).x, y: my + phoneTag(o.width).y - 36 } : { x: mx - 4, y: my - 6 },
      });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(sec);
    const words = sec.querySelector(".xh-copy > div");
    if (words) ro.observe(words);
    document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, [phone, stage.x, stage.r]);

  // ── the scene ────────────────────────────────────────────────────────
  useEffect(() => {
    const sec = section.current;
    const sl = sleigh.current;
    const wm = word.current;
    const wi = wordIn.current;
    const box = sackBox.current;
    const fall = sackFall.current;
    const mist = spray.current;
    const puff = thump.current;
    const pic = sl?.querySelector("img");
    if (!sec || !sl || !wm || !wi || !box || !fall || !mist || !puff || !pic) return;

    const done = () => {
      wm.style.transform = wi.style.transform = "none";
      fall.style.opacity = "1";
      setWritten(true);
      setPhase("open");
      crash.current?.show();
      letters(0);
    };
    /** CRASH comes apart, each letter lower than the one before, like the chart. */
    const letters = (ms: number) =>
      wm.querySelectorAll<HTMLElement>(".xh-drop").forEach((l, i) => {
        const end = `translateY(${[0.02, 0.08, 0.12, 0.2, 0.3][i]}em) rotate(${[-5, 4, -7, 8, 17][i]}deg)`;
        l.style.transform = end;
        if (ms) play(l, [{ transform: "none" }, { transform: `translateY(${0.34 + i * 0.04}em) rotate(${[6, -8, 9, -10, 30][i]}deg)`, offset: 0.4 }, { transform: end }], { duration: ms + i * 70, easing: "cubic-bezier(.3,.9,.4,1)" });
      });
    if (reduce) {
      done();
      return;
    }

    let visible = false;
    let started = false;
    const timers: number[] = [];
    const after = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
    const films: Animation[] = [];
    const play = (el: Element, frames: Keyframe[], o: KeyframeAnimationOptions) => {
      const a = el.animate(frames, { easing: "linear", ...o });
      films.push(a);
      return a;
    };

    const size = () => {
      const r = sec.getBoundingClientRect();
      const isPhone = r.width < 768;
      const w = isPhone ? Math.min(r.width * 0.98, 520) : Math.min(Math.max(r.width * 0.5, 560), 880);
      sl.style.width = `${w}px`;
      return { r, W: r.width, sw: w, sh: w * SLEIGH_AR, y0: isPhone ? 16 : Math.max(18, r.height * 0.04), isPhone };
    };
    /** Santa crosses from right to left, once: a second pass ran over the words he wrote. */
    const cross = (g: ReturnType<typeof size>, ms: number) => {
      const from = g.W + 30;
      const to = -(g.sw + 30);
      const a = play(
        sl,
        [{ transform: `translate3d(${from}px,${g.y0}px,0)` }, { transform: `translate3d(${to}px,${g.y0}px,0)` }],
        { duration: ms },
      );
      sl.classList.add("is-on");
      a.onfinish = () => sl.classList.remove("is-on");
      return (x: number) => ((from - x) / (from - to)) * ms; // when his left edge is at x
    };

    const intro = () => {
      started = true;
      const g = size();
      const ms = g.isPhone ? 3800 : 5000;
      const when = cross(g, ms);

      // the spray writes the words right behind the bottle: the window slides
      // in from the right while its contents slide back by as much
      const w = (wm.parentElement ?? wm).getBoundingClientRect(); // (the window itself starts shifted)
      const a = when(w.right - g.r.left - NOZZLE.x * g.sw);
      const b = when(w.left - g.r.left - NOZZLE.x * g.sw);
      play(wm, [{ transform: "translateX(100%)" }, { transform: "none" }], { delay: a, duration: b - a, fill: "both" }).onfinish = () => {
        setWritten(true);
        chart();
      };
      play(wi, [{ transform: "translateX(-100%)" }, { transform: "none" }], { delay: a, duration: b - a, fill: "both" });
      play(mist, [{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }], { delay: a - 120, duration: b - a + 300, fill: "both" });

      // the drop, when the back of the sleigh is over the sack
      const k = box.getBoundingClientRect();
      const cx = k.left - g.r.left + k.width / 2;
      const drop = Math.min(when(cx - REAR.x * g.sw), ms * 0.9);
      const high = g.y0 + REAR.y * g.sh - (k.top - g.r.top);
      const FALL = 850;
      const frames: Keyframe[] = [];
      for (let i = 0; i <= 14; i++) {
        const u = i / 14;
        const e = u * u; // gravity
        frames.push({
          opacity: 1,
          transform: `translate3d(0,${(high * (1 - e)).toFixed(1)}px,0) rotate(${(-24 * (1 - e) + Math.sin(u * Math.PI) * 10).toFixed(2)}deg) scale(${(0.4 + 0.6 * e).toFixed(3)})`,
        });
      }
      const f = play(fall, frames, { delay: drop, duration: FALL });
      f.onfinish = () => {
        fall.style.opacity = "1";
        fall.classList.add("is-landed");
        play(puff, [{ transform: "translate(-50%,0) scale(.35,.2)", opacity: 1 }, { transform: "translate(-50%,-26%) scale(1.15,1)", opacity: 0.9, offset: 0.45 }, { transform: "translate(-50%,10%) scale(1.5,.9)", opacity: 0 }], { duration: 950, easing: "cubic-bezier(.15,.7,.4,1)" });
        setPhase("landed");
        chart();
      };
    };

    // once the words are written and the sack is down: the crash
    let ready = 0;
    const chart = () => {
      if (++ready < 2) return;
      after(120, () => {
        const hit = () => {
          setPhase("open");
          letters(620);
          const flashEl = flash.current;
          if (flashEl) play(flashEl, [{ opacity: 0.38 }, { opacity: 0 }], { duration: 420, easing: "ease-out" });
          const k = sec.clientWidth < 768 ? 5 : 9;
          const shake = [[0, 0], [-1, 0.9], [0.9, -0.7], [-0.6, 0.5], [0.4, -0.3], [-0.2, 0.1], [0, 0]].map(([x, y]) => ({ translate: `${x * k}px ${y * k}px` }) as Keyframe);
          sec.querySelectorAll(".xh-bg, .xh-sign, .xh-copy, .xh-crash, .xh-stage").forEach((el) => play(el, shake, { duration: 460 }));
          fall.classList.remove("is-landed");
          play(fall, [{ transform: "scale(1.2,.74)" }, { transform: "scale(.93,1.1)", offset: 0.5 }, { transform: "none" }], { duration: 520, easing: "cubic-bezier(.3,1.4,.5,1)" });
        };
        crash.current ? crash.current.play((a) => films.push(a), hit) : hit();
      });
    };

    // play once the sleigh has loaded and decoded, and the hero is in view
    const tryStart = () => {
      if (started || !visible) return;
      if (!pic.complete || !pic.naturalWidth) return void after(150, tryStart);
      started = true;
      const go = () => intro();
      pic.decode ? pic.decode().then(go, go) : go();
    };
    let fallback = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (!visible) return;
        tryStart();
        // slow connection: don't leave an empty stage, show the last frame
        fallback ||= window.setTimeout(() => {
          if (started) return;
          started = true;
          done();
        }, 7000);
      },
      { threshold: 0.25 },
    );
    io.observe(sec);

    return () => {
      timers.forEach(clearTimeout);
      clearTimeout(fallback);
      films.forEach((a) => {
        a.onfinish = null;
        a.cancel();
      });
      sl.classList.remove("is-on");
      fall.classList.remove("is-landed");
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
      aria-label="SENTIRE Christmas price crash"
    >
      <style>{`
        .xh { background: linear-gradient(180deg, #050b20 0%, #0b1a3d 55%, #142c5c 100%); color: #f7f1e6;
          height: clamp(660px, calc(100svh - 116px), 900px); }
        @media (max-width: 767px) { .xh { height: max(600px, min(760px, calc(100svh - 180px))); } }
        .xh-bg { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position: 50% 100%;
          opacity:0; transition: opacity .9s ease; }
        .xh-bg.is-in { opacity:1; }
        @media (max-width: 767px) { .xh-bg { object-position: 72% 100%; } .xh-mist { display:none; } }
        .xh-shade { position:absolute; inset:0; pointer-events:none;
          background: linear-gradient(90deg, rgba(5,11,32,.78) 0%, rgba(5,11,32,.45) 38%, rgba(5,11,32,0) 62%); }
        @media (max-width: 767px) { .xh-shade { background: linear-gradient(180deg, rgba(5,11,32,.25) 0%, rgba(5,11,32,.55) 18%, rgba(5,11,32,.35) 52%, rgba(5,11,32,0) 70%); } }
        .xh-mist { position:absolute; left:-20%; width:140%; top:8%; opacity:.28; pointer-events:none;
          -webkit-mask-image: radial-gradient(ellipse 50% 45% at 50% 50%, #000 30%, transparent 100%);
          mask-image: radial-gradient(ellipse 50% 45% at 50% 50%, #000 30%, transparent 100%); }

        .xh-sleigh { position:absolute; left:0; top:0; z-index:4; transform-origin: 0 0; visibility:hidden; pointer-events:none; }
        .xh-sleigh.is-on { visibility:visible; }
        .xh-sleigh > div { animation: xhBobSl .6s ease-in-out infinite alternate; animation-play-state: paused; }
        .xh-sleigh.is-on > div { animation-play-state: running; }
        @keyframes xhBobSl { from { transform: translate3d(0,-5px,0) rotate(-.7deg); } to { transform: translate3d(0,5px,0) rotate(.7deg); } }
        .xh-sleigh img { display:block; width:100%; height:auto; }
        /* gold mist trailing from the bottle he holds up */
        .xh-spray { position:absolute; left:${NOZZLE.x * 100}%; top:${NOZZLE.y * 100}%; width:0; height:0; opacity:0; }
        .xh-spray::before { content:''; position:absolute; left:-54px; top:-42px; width:236px; height:92px;
          background: radial-gradient(ellipse 76% 54% at 24% 45%, rgba(255,232,160,.85) 0%, rgba(255,214,130,.3) 32%, transparent 70%);
          -webkit-mask-image: linear-gradient(90deg, transparent, #000 25%); mask-image: linear-gradient(90deg, transparent, #000 25%); }
        .xh-spray i { position:absolute; left:0; top:0; width:3px; height:3px; border-radius:50%; background:#ffe9ad; opacity:0;
          box-shadow: 14px -9px 0 1px #ffe39a, 26px 7px #fff2c4, 41px -15px 0 1px #ffd877, 52px 11px 0 .5px #ffe39a, 67px -4px #fff2c4, 78px 19px 0 1px #ffd877,
            93px -13px 0 .5px #ffe39a, 106px 8px #ffe9ad, 118px 24px 0 1px #ffd877, 131px -3px #fff2c4, 34px 20px #ffe9ad, 60px 27px 0 .5px #ffe39a, 88px 33px #ffd877; }
        .xh-sleigh.is-on .xh-spray i { animation: xhSpark .9s linear infinite; }
        .xh-sleigh.is-on .xh-spray i + i { animation-delay: -.45s; }
        @keyframes xhSpark { 0% { transform: translate3d(0,0,0) scale(.4); opacity:0; } 20% { opacity:1; } 100% { transform: translate3d(46px,20px,0) scale(1.25); opacity:0; } }
        /* the snow it throws up when it lands */
        .xh-thump { position:absolute; left:50%; bottom:-6%; width:210%; height:46%; opacity:0; pointer-events:none;
          background: radial-gradient(circle at 12% 70%, #fff 0 2.5px, transparent 3.5px), radial-gradient(circle at 22% 38%, #fff 0 3px, transparent 4px),
            radial-gradient(circle at 31% 64%, #fff 0 2px, transparent 3px), radial-gradient(circle at 40% 26%, #fff 0 2px, transparent 3px),
            radial-gradient(circle at 60% 30%, #fff 0 3px, transparent 4px), radial-gradient(circle at 69% 60%, #fff 0 2.5px, transparent 3.5px),
            radial-gradient(circle at 79% 36%, #fff 0 2px, transparent 3px), radial-gradient(circle at 90% 68%, #fff 0 3px, transparent 4px),
            radial-gradient(ellipse 50% 42% at 50% 88%, rgba(255,255,255,.75), transparent); }

        /* a window that slides in, its contents sliding back: the words appear where they stand */
        .xh-sign { position:absolute; left:50%; transform:translateX(-50%); z-index:3; pointer-events:none; aspect-ratio: 795 / 115; }
        .xh-word { position:absolute; inset:-30px 0; overflow:hidden; transform: translateX(100%); }
        .xh-sign[data-written] .xh-word { overflow:visible; }
        .xh-word-in { position:absolute; inset:30px 0; display:block; transform: translateX(-100%);
          background: radial-gradient(ellipse 50% 50% at 50% 50%, rgba(255,206,110,.2), transparent); }
        .xh-word-in { container-type: inline-size; }
        .xh-logo { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; white-space:nowrap;
          font-family: var(--font-display); font-weight: 800; font-size: 12.3cqw; line-height:1.15; letter-spacing: .01em; text-transform: uppercase; }
        .xh-logo em { font-style:normal; padding: 0 .04em;
          background: linear-gradient(180deg, #fff6d8 0%, #f3cf73 48%, #c58f2e 100%); -webkit-background-clip: text; background-clip: text; color: transparent; }
        .xh-logo .fall { margin-left:.26em; display:inline-flex; }
        .xh-logo .xh-drop { display:inline-block; transform-origin: 50% 80%; color:#ff3049; text-shadow: 0 .035em 0 #a80d24, 0 .07em 0 #6d0817, 0 .1em .25em rgba(255,48,73,.45); }
        .xh-flash { position:absolute; inset:0; z-index:8; pointer-events:none; opacity:0; background: radial-gradient(circle at 70% 70%, #ff3148, #a30a20 70%); }

        .xh-copy h1 { font-family: var(--font-display); letter-spacing: -0.03em; color:#fbf6ec; }
        .xh-copy h1 .l1 { display:block; font-weight: 700; }
        .xh-copy h1 .l2 { display:block; font-weight: 300; color:#f3cf73; }
        .xh-btn { display:inline-flex; align-items:center; gap:8px; border-radius:999px; font-size:14px; font-weight:600;
          padding: 13px 22px; transition: transform .2s ease, box-shadow .2s ease, background .2s ease; }
        .xh-btn:active { transform: scale(.97); }
        @media (max-width: 767px) { .xh-btn { font-size: 13.5px; padding: 11px 18px; } }
        .xh-btn.gold { background: linear-gradient(180deg,#f6d98b,#d9a944); color:#2a1606; box-shadow: 0 8px 24px rgba(217,169,68,.35); }
        .xh-btn.gold:hover { box-shadow: 0 10px 30px rgba(217,169,68,.55); }
        .xh-btn.ghost { border:1px solid rgba(247,241,230,.45); color:#f7f1e6; background: rgba(5,11,32,.55); }
        .xh-btn.ghost:hover { background: rgba(247,241,230,.12); }
        .xh-chip { align-self:flex-start; width:fit-content; display:inline-flex; align-items:center; gap:8px; border-radius:999px; padding:6px 12px; font-size:12px;
          background: rgba(179,18,43,.85); color:#fff3d6; letter-spacing:.04em; }

        .xh-stage { position:absolute; z-index:3; }
        .xh-sack-fall { position:absolute; inset:0; transform-origin: 50% 100%; opacity:0; }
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
          .xh-bottle .bob, .xh-glow { animation:none !important; }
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

      {/* PRICES CRASH, written in the sky, with the time left */}
      <div
        className="xh-sign"
        data-written={written || undefined}
        style={{ top: phone ? 46 : "8%", width: phone ? "min(84vw, 330px)" : "clamp(420px, 50vw, 740px)" }}
        aria-hidden
      >
        <div ref={word} className="xh-word">
          <span ref={wordIn} className="xh-word-in">
            <span className="xh-logo">
              <em>Prices</em>
              <span className="fall">
                {[..."Crash"].map((c, i) => (
                  <span key={i} className="xh-drop">{c}</span>
                ))}
              </span>
            </span>
          </span>
        </div>
        <SaleTimer />
      </div>

      {box && <PriceCrash ref={crash} box={box} />}
      <div ref={flash} className="xh-flash" aria-hidden />
      <CrashTape />

      <div ref={sleigh} className="xh-sleigh" aria-hidden>
        <div>
          <img src="/xmas/sleigh.webp" alt="" width={1600} height={482} decoding="async" />
          <span ref={spray} className="xh-spray">
            <i />
            <i />
          </span>
        </div>
      </div>

      {/* the sack, and the Christmas offers that come out of it */}
      <div
        className="xh-stage"
        style={
          phone
            ? { left: "50%", bottom: 38, width: 104, height: 128, transform: "translateX(-50%)" }
            : { left: stage.x, bottom: 58, width: Math.round(Math.min(200, Math.max(130, stage.r * 0.8))), aspectRatio: "600 / 741", transform: "translateX(-50%)" }
        }
      >
        <div className="xh-glow" style={{ top: `${MOUTH * 100}%` }} aria-hidden />
        <SackOfferFan open={phase === "open"} phone={phone} at={stage.x} onShop={() => onNavigate?.("perfumes", { size: 50 })} />
        <div ref={sackBox} className="absolute inset-0" aria-hidden>
          <span className="xh-shadow" />
          <span ref={thump} className="xh-thump" />
          <div ref={sackFall} className="xh-sack-fall">
            <img src="/xmas/sack.webp?v=pc" alt="" style={{ opacity: phase === "open" ? 0 : 1 }} />
            <img src="/xmas/sack-open.webp?v=pc" alt="" style={{ opacity: phase === "open" ? 1 : 0 }} />
          </div>
        </div>
      </div>

      {/* the words, there from the first paint */}
      <div className="xh-copy relative z-[6] mx-auto h-full max-w-[1440px] px-5 sm:px-10 lg:px-14">
        <div
          className={phone ? "pt-[186px]" : "flex h-full w-[46%] max-w-[560px] flex-col justify-center pt-[13%]"}
        >
          {!phone && <span className="xh-chip">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#f4c542" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7" />
            </svg>
            The SENTIRE Christmas edit
          </span>}
          <h1 className="text-[clamp(25px,7.6vw,32px)] leading-[1.05] sm:mt-4 sm:text-[clamp(40px,4.6vw,70px)]">
            <span className="l1">Gift a scent</span>
            <span className="l2"><span>they'll never forget.</span></span>
          </h1>
          <p className="mt-3 max-w-[min(61vw,440px)] text-[14px] leading-snug text-[#e8e1d2] sm:mt-4 sm:text-[16.5px] sm:leading-relaxed">
            {phone
              ? `Eleven extraits with 35%+ perfume oil, from ₹${lowest.toLocaleString("en-IN")}.`
              : `Eleven extraits de parfum with 35%+ perfume oil, from ₹${lowest.toLocaleString("en-IN")}. Santa has packed them all in one sack.`}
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

    </section>
  );
}

/** Phones: the tags stand either side of the sack (px from its mouth), the arrow lands on the right one. */
const phoneTag = (w: number) => ({ x: Math.min(112, w / 2 - 52), y: 48 });

/** The two main Christmas offers (the bag works out the rest): they fly out of the open sack one by one and fan out above it. */
const SACK_OFFERS = [
  ["Any 3 × 50 ml", "₹2,999"],
  ["With a 50 ml", "10 ml free"],
];
function SackOfferFan({ open, phone, at, onShop }: { open: boolean; phone: boolean; at: number; onShop: () => void }) {
  const mouth = useRef<HTMLDivElement | null>(null);
  const [spot, setSpot] = useState({ x: 106, y: -30 });
  // Where the tags settle, from the sack's mouth (px): measured, so they stay
  // below the buttons (which sit lower on phones with large text) and on screen.
  useEffect(() => {
    const fit = () => {
      const m = mouth.current?.getBoundingClientRect();
      if (!m) return;
      const w = document.documentElement.clientWidth;
      if (phone) return setSpot(phoneTag(w));
      const x = Math.min(135, w - at - 74);
      setSpot({ x, y: -95 });
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [open, phone, at]); // `at`: the middle of the sack
  const spots = [[-spot.x, spot.y, -5], [spot.x, spot.y, 5]];
  if (phone) spots.reverse(); // the crash lands on ₹2,999
  return (
    <div ref={mouth} className="xh-of" style={{ top: `${MOUTH * 100}%` }}>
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

/** Time left until Christmas morning (25 Dec, 00:00 India time). The offer
 *  itself runs to 6 Jan, so this counts to Christmas, not to the sale's end. */
function christmasAt(now = new Date()) {
  return Date.UTC(now.getFullYear(), 11, 24, 18, 30, 0); // 25 Dec 00:00 IST
}
function SaleTimer() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const left = christmasAt() - now;
  if (left <= 0) return null; // Christmas is here: no countdown
  const d = Math.floor(left / 864e5);
  const h = Math.floor((left / 36e5) % 24);
  const m = Math.floor((left / 6e4) % 60);
  const sec = Math.floor((left / 1e3) % 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <span className="xh-timer" role="timer" aria-label={`Christmas in ${d} days ${h} hours ${m} minutes`}>
      <style>{`
        .xh-timer { opacity:0; transition: opacity .5s ease; position:absolute; left:50%; top:calc(100% + 12px); transform:translateX(-50%); display:flex; align-items:center; gap:8px;
          white-space:nowrap; color:#fbf6ec; font-family: var(--font-sans); }
        .xh-sign[data-written] .xh-timer { opacity:1; }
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
      <span className="lbl">Christmas in</span>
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
