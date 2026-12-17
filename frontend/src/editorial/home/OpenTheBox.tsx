import { useCallback, useEffect, useRef, useState } from "react";
import { DISCOVERY_FRAGRANCES, displayName } from "../discovery/data";
import { usePrefersReducedMotion } from "../motion";
import { DISCOVERY_PRICE } from "../../utils/offers";

/**
 * "Open the box": the Discovery Set on the landing page. Scrolling turns the
 * real case past all its printed sides, flips the lid, and lets the six vials
 * fly out. Then a tap (or a swipe) brings one forward and the whole room
 * takes that perfume's colour.
 *
 * The box is a CSS 3D object with the real artwork on its faces and the vials
 * are the real photographs. Scrolling only turns the box. The opening itself
 * is worked out once and handed to the browser as a finished film (Web
 * Animations on transform and opacity), so it plays on the GPU and stays
 * smooth whatever the page's own thread is doing. At rest nothing runs.
 */

const ART = "/discovery/open";
const W = 205;
const H = 328;
const D = 148;
const SEAM_F = 0.285; // the lid's slanted cut: lower at the front,
const SEAM_B = 0.175; // higher at the hinge
const VIAL_RATIO = 200 / 1180;
const TURN = 3400; // ms each perfume holds the stage
const FILM = 2500; // ms from the lid's first move to six vials in a row
const FRAMES = 36;
const TURNED = 0.72; // the share of the section's scroll that turns the box

/** The room for each perfume, in the order the vials stand. */
const ROOMS: Record<string, { room: string; deep: string; tint: string }> = {
  mirai: { room: "#7d0f1f", deep: "#37060d", tint: "#ffb3a6" },
  calantha: { room: "#b4604a", deep: "#592a20", tint: "#ffe0cf" },
  "purple-oud": { room: "#4a1b66", deep: "#1f0a2e", tint: "#dcb8ff" },
  rich: { room: "#12567d", deep: "#072638", tint: "#b7e6ff" },
  seductive: { room: "#8f6a0c", deep: "#3d2b04", tint: "#ffe694" },
  "deep-crush": { room: "#4d5a2c", deep: "#1f2610", tint: "#e4efb6" },
};
const SCENTS = Object.keys(ROOMS).map((id) => {
  const f = DISCOVERY_FRAGRANCES.find((x) => x.id === id)!;
  return { ...f, ...ROOMS[id], label: displayName(f.name) };
});

/** What stands either side of the box as each face comes round. */
const WORDS: { a: string; b: string; from: number; to: number; dark?: boolean }[] = [
  { a: "Six perfumes.", b: "One black box.", from: -1, to: 0.17 },
  { a: "Irresistibly", b: "rare.", from: 0.25, to: 0.46 },
  { a: "The coolest thing", b: "somebody can own.", from: 0.55, to: 0.78, dark: true },
  { a: "Just", b: "feel it.", from: 0.87, to: 2 },
];

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const part = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const ease = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const back = (t: number) => 1 + 2.1 * (t - 1) ** 3 + 1.1 * (t - 1) ** 2;
function track(p: number, at: number[], v: number[]) {
  if (p <= at[0]) return v[0];
  for (let i = 1; i < at.length; i++) if (p <= at[i]) return lerp(v[i - 1], v[i], ease(part(p, at[i - 1], at[i])));
  return v[v.length - 1];
}
const list = (s: string) => {
  const a = s.split(",").map((x) => x.trim().toLowerCase());
  return a.length > 1 ? `${a.slice(0, -1).join(", ")} and ${a.at(-1)}` : a[0];
};

type Props = {
  onAddToCart?: (item: any, size?: number, price?: number) => void;
  onOpenCart?: () => void;
  onExplore?: () => void;
};

export default function OpenTheBox({ onAddToCart, onOpenCart, onExplore }: Props) {
  const reduced = usePrefersReducedMotion();
  const root = useRef<HTMLElement | null>(null);
  const stage = useRef<HTMLDivElement | null>(null);
  const box = useRef<HTMLDivElement | null>(null);
  const lid = useRef<HTMLDivElement | null>(null);
  const beam = useRef<HTMLDivElement | null>(null);
  const floor = useRef<HTMLDivElement | null>(null);
  const warn = useRef<HTMLDivElement | null>(null);
  const shades = useRef<(HTMLElement | null)[]>([]);
  const vials = useRef<(HTMLButtonElement | null)[]>([]);
  const words = useRef<(HTMLDivElement | null)[]>([]);
  const stand = useRef<(lifted: boolean) => void>(() => {}); // put the six in their row, the chosen one forward
  const glide = useRef(0);
  const about = useRef<HTMLDivElement | null>(null);
  const panel = useRef<HTMLDivElement | null>(null);

  const [open, setOpen] = useState(false); // the vials are out: names, notes and the button are live
  const [active, setActive] = useState(0);
  const [before, setBefore] = useState(0);
  const [held, setHeld] = useState(0); // counts the reader's own picks; each restarts the clock
  const [seen, setSeen] = useState(false);
  const [added, setAdded] = useState(false);
  const now = useRef({ active: 0 });
  now.current.active = active;

  const pick = useCallback((i: number, mine = false) => {
    const next = (i + SCENTS.length) % SCENTS.length;
    if (next !== now.current.active) {
      setBefore(now.current.active);
      setActive(next);
      now.current.active = next;
    }
    if (mine) setHeld((n) => n + 1);
  }, []);

  // ── turning, opening, standing ────────────────────────────────────────────
  useEffect(() => {
    const sec = root.current;
    const st = stage.current;
    const bx = box.current;
    const ld = lid.current;
    const bm = beam.current;
    if (!sec || !st || !bx || !ld || !bm) return;
    let vw = 0;
    let vh = 0;
    let S = 1;
    let phone = false;
    let big = 400; // a vial at its largest, which is how it is drawn: scaled down it stays sharp
    let restY = 0; // where the shut box stands, from the middle of the stage
    let midY = 0; // where the chosen vial stands, from the middle of the stage
    let top = 0;
    let span = 1;
    let near = false;
    let raf = 0;
    let last = 0;
    let turn = -0.35; // 0 → 1: once round, front to front
    let want = turn;
    let state: "shut" | "film" | "open" = "shut";
    let film: Animation[] = [];
    let timer = 0;

    const locate = () => {
      const r = sec.getBoundingClientRect();
      top = r.top + window.scrollY;
      span = Math.max(1, r.height - window.innerHeight);
    };
    const measure = () => {
      vw = st.clientWidth;
      vh = st.clientHeight;
      phone = vw < 820;
      S = Math.min((vw * (phone ? 0.46 : 0.2)) / W, (vh * (phone ? 0.38 : 0.48)) / H);
      restY = vh * 0.035;
      if (phone) {
        // between the two lines of words, and never over them
        let from = 0;
        let to = vh;
        words.current.forEach((el) => {
          if (!el) return;
          const [a, b] = el.children as unknown as HTMLElement[];
          from = Math.max(from, a.offsetTop + a.offsetHeight);
          to = Math.min(to, b.offsetTop);
        });
        S = Math.min(S, (to - from - 24) / (H * 1.13));
        restY = (from + to) / 2 - vh / 2 - H * S * 0.03; // seen from a little above, it looks lower than it is
      }
      st.style.setProperty("--s", S.toFixed(4));
      // the free room between the site header and the words under the vials
      const head = parseFloat(getComputedStyle(st).getPropertyValue("--head")) || 150;
      const foot = (panel.current?.offsetTop ?? vh * 0.7) + (about.current?.offsetTop ?? 0) - (phone ? 20 : 4);
      big = Math.min((foot - head - (phone ? 26 : 10)) / 1.11, 600);
      midY = foot - (big * 1.11) / 2 - vh / 2;
      st.style.setProperty("--vh", `${Math.round(big)}px`);
      // the shadow lies under the standing box
      if (floor.current) floor.current.style.transform = `translate(-50%,-50%) translate3d(0px,${(restY + (H * S * 1.1) / 2).toFixed(1)}px,-60px)`;
      // the lime circle is small and scaled up by the GPU
      st.style.setProperty("--cover", ((Math.hypot(vw, vh) / 2 + 20) / 150).toFixed(2));
    };

    // the case at a moment of the film: q 0 is shut, 1 is open with the vials out
    const boxAt = (q: number) => {
      const p = 0.42 + q * 0.52;
      const tilt = track(p, [0.42, 0.54, 0.78, 0.94], [-9, -30, -26, -17]);
      const by = track(p, [0.42, 0.54, 0.7, 0.94], [restY, ...(phone ? [0.1, 0.16, 0.2] : [0.15, 0.24, 0.36]).map((n) => n * vh)]);
      const bs = track(p, [0.42, 0.94], phone ? [1, 0.9] : [1.08, 1]);
      const lt = part(p, 0.45, 0.6);
      const glow = ease(part(p, 0.48, 0.62));
      return { p, tilt, by, bs, lid: lt ? 118 * back(lt) : 0, glow, light: glow * lerp(1, 0.75, part(p, 0.8, 0.94)) };
    };
    const boxCss = (by: number, tilt: number, ry: number, bs: number) =>
      `translate3d(0px,${by.toFixed(1)}px,0px) rotateX(${tilt.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale3d(${bs.toFixed(3)},${bs.toFixed(3)},${bs.toFixed(3)})`;
    const lidCss = (d: number) => `rotateX(${d.toFixed(2)}deg)`;
    const beamCss = (b: ReturnType<typeof boxAt>) =>
      `translate(-50%,-72%) translate3d(0px,${(b.by - 0.2 * H * S * b.bs).toFixed(1)}px,-2px) scale(${lerp(0.5, 1, b.glow).toFixed(3)},${lerp(0.2, 1, b.glow).toFixed(3)})`;
    const vialCss = (x: number, y: number, z: number, rx: number, rz: number, sc: number) =>
      `translate(-50%,-50%) translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale(${sc.toFixed(4)})`;

    // the row: everyone gets one place, the chosen one gets more, all stay in view
    const row = (chosen: number) => {
      const wide = SCENTS.map((_, i) => (i === chosen ? (phone ? 1.95 : 2.15) : 1));
      const total = wide.reduce((a, b) => a + b, 0);
      const unit = Math.min((vw * (phone ? 0.89 : 0.72)) / total, phone ? 92 : 136);
      let edge = (-total * unit) / 2;
      return wide.map((w, i) => {
        const c = edge + (w * unit) / 2;
        edge += w * unit;
        const slot = i - 2.5;
        return i === chosen
          ? { x: c * 0.9, y: midY, z: 130, r: slot * 1.4 - 3, s: 1 }
          : { x: c, y: midY + slot * slot * vh * 0.0065, z: 92, r: slot * 2.4, s: phone ? 0.6 : 0.62 };
      });
    };
    // a vial at a moment of the film: standing in the case, up through its mouth, over to its place
    const vialAt = (i: number, b: ReturnType<typeof boxAt>, spot: ReturnType<typeof row>[number]) => {
      const BH = H * S;
      const order = [4, 2, 0, 1, 3, 5][i]; // the middle ones first
      const t = part(b.p, 0.56 + order * 0.038, 0.69 + order * 0.038);
      const rise = ease(part(t, 0, 0.5));
      const fly = ease(part(t, 0.42, 1));
      const tr = (b.tilt * Math.PI) / 180;
      const z0 = (i < 3 ? 32 : -30) * S * b.bs;
      const y0 = lerp(0.09, -0.72, rise) * BH * b.bs;
      const spin = Math.sin(fly * Math.PI) * (i % 2 ? 38 : -38);
      return vialCss(
        lerp(((i % 3) - 1) * 60 * S * b.bs, spot.x, fly),
        lerp(b.by + y0 * Math.cos(tr) - z0 * Math.sin(tr), spot.y, fly) - Math.sin(fly * Math.PI) * vh * 0.07,
        lerp(y0 * Math.sin(tr) + z0 * Math.cos(tr), spot.z, fly),
        b.tilt * (1 - fly),
        spot.r * fly + spin,
        lerp(((0.79 * BH) / big) * b.bs, spot.s, fly),
      );
    };

    stand.current = (lifted) => {
      row(lifted ? now.current.active : -1).forEach((v, i) => {
        const el = vials.current[i];
        if (el) el.style.transform = vialCss(v.x, v.y, v.z, 0, v.r, v.s);
      });
    };
    // the film's last frame, as plain styles
    const settle = () => {
      const b = boxAt(1);
      bx.style.transform = boxCss(b.by, b.tilt, 360, b.bs);
      ld.style.transform = lidCss(b.lid);
      bm.style.transform = beamCss(b);
      bm.style.opacity = b.light.toFixed(3);
    };

    const roll = () => {
      state = "film";
      sec.classList.add("is-ajar");
      const at = Array.from({ length: FRAMES + 1 }, (_, k) => boxAt(k / FRAMES));
      const spots = row(-1);
      const opt: KeyframeAnimationOptions = { duration: FILM, easing: "linear", fill: "both" };
      film = [
        bx.animate(at.map((b) => ({ transform: boxCss(b.by, b.tilt, 360, b.bs) })), opt),
        ld.animate(at.map((b) => ({ transform: lidCss(b.lid) })), opt),
        bm.animate(at.map((b) => ({ transform: beamCss(b), opacity: b.light })), opt),
        ...vials.current.flatMap((el, i) => (el ? [el.animate(at.map((b) => ({ transform: vialAt(i, b, spots[i]) })), opt)] : [])),
      ];
    };
    const endFilm = () => {
      film.forEach((a) => a.cancel());
      film = [];
    };
    const openUp = () => {
      roll();
      film[0].onfinish = () => {
        stand.current(false);
        settle();
        endFilm();
        state = "open";
        void bx.offsetWidth; // the row is where the next move starts from
        setOpen(true);
      };
    };
    const shut = () => {
      setOpen(false);
      stand.current(false);
      state = "film";
      timer = window.setTimeout(() => {
        roll();
        film.forEach((a) => {
          a.currentTime = FILM;
          a.playbackRate = -1.9;
        });
        film[0].onfinish = () => {
          turn = 1;
          state = "shut";
          drawTurn();
          ld.style.transform = "";
          bm.style.opacity = "0";
          endFilm();
          sec.classList.remove("is-ajar");
          start();
        };
      }, 260);
    };

    const drawTurn = () => {
      const t = turn;
      const ry = track(t, [0, 0.13, 0.31, 0.44, 0.6, 0.76, 1], [24, 30, 74, 104, 172, 194, 360]);
      const tilt = track(t, [-0.2, 0.13], [-4, -9]);
      const by = restY;
      const bs = track(t, [-0.33, 0.09, 1], phone ? [0.8, 1, 1] : [0.8, 1.1, 1.08]);
      bx.style.transform = boxCss(by, tilt, ry, bs);
      // light: every side darkens as it turns away
      shades.current.forEach((el, i) => {
        if (el) el.style.opacity = (0.66 * (1 - Math.max(0, Math.cos((([0, -90, 90, 180][i] + ry - 14) * Math.PI) / 180)))).toFixed(3);
      });
      // the WARNING side floods the room with the print's own colour
      if (warn.current) {
        const f = ease(part(t, 0.44, 0.6)) * (1 - ease(part(t, 0.78, 0.93)));
        warn.current.style.transform = `translate(-50%,-50%) scale(calc(var(--cover) * ${f.toFixed(4)}))`;
        warn.current.style.visibility = f > 0.001 ? "visible" : "hidden";
        sec.classList.toggle("is-lime", f > 0.5);
      }
      words.current.forEach((el, i) => {
        if (!el) return;
        const w = WORDS[i];
        const inn = i ? ease(part(t, w.from, w.from + 0.1)) : 1;
        const out = ease(part(t, w.to, w.to + 0.08));
        const o = inn * (1 - out);
        el.style.visibility = o > 0.004 ? "visible" : "hidden";
        if (o <= 0.004) return;
        el.style.opacity = o.toFixed(3);
        const [a, b] = el.children as unknown as HTMLElement[];
        const dx = (1 - inn) * -vw * 0.12 + out * vw * 0.05;
        a.style.transform = `translate3d(${dx.toFixed(1)}px,0,0)`;
        b.style.transform = `translate3d(${(-dx).toFixed(1)}px,0,0)`;
      });
    };

    const tick = (t: number) => {
      raf = 0;
      if (state !== "shut") return void (last = 0);
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
      last = t;
      turn += (want - turn) * (1 - Math.exp(-dt * 11));
      if (Math.abs(want - turn) < 0.0006) turn = want;
      drawTurn();
      if (turn > 0.985) openUp();
      else if (near && turn !== want) raf = requestAnimationFrame(tick);
      else last = 0;
    };
    const start = () => {
      if (!raf && near && state === "shut" && turn !== want) raf = requestAnimationFrame(tick);
    };
    const scrolled = () => {
      if (!near) return;
      want = clamp((window.scrollY - top) / span / TURNED, -0.35, 1);
      if (state === "open" && want < 0.9) shut();
      else start();
    };

    const resize = () => {
      locate();
      measure();
      if (reduced || state === "open") {
        stand.current(true);
        settle();
      } else if (state === "shut") drawTurn();
      scrolled();
    };

    if (reduced) {
      state = "open";
      sec.classList.add("is-ajar", "is-near");
      resize();
      setOpen(true);
    }
    // nothing in here is drawn, or even laid out, until it is about to be seen
    const io = new IntersectionObserver(
      ([e]) => {
        near = e.isIntersecting;
        sec.classList.toggle("is-near", near || reduced);
        if (!near) return;
        resize();
        if (state === "shut") {
          turn = want;
          drawTurn();
        }
      },
      { rootMargin: "70% 0px" },
    );
    io.observe(sec);
    const seenIO = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.2 });
    seenIO.observe(st);
    // inside a ResizeObserver callback layout is fresh, so reading it is free
    const ro = new ResizeObserver(() => near && resize());
    ro.observe(st);
    const bodyRo = new ResizeObserver(locate); // sections above changing height move this one
    bodyRo.observe(document.body);
    window.addEventListener("scroll", scrolled, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(glide.current);
      clearTimeout(timer);
      endFilm();
      sec.classList.remove("is-ajar", "is-lime", "is-near");
      io.disconnect();
      seenIO.disconnect();
      ro.disconnect();
      bodyRo.disconnect();
      window.removeEventListener("scroll", scrolled);
    };
  }, [reduced]);

  // once they are out, a change of perfume is one CSS transition
  useEffect(() => {
    if (open) stand.current(true);
  }, [open, active]);

  // each perfume takes its turn while nobody is choosing
  useEffect(() => {
    if (!open || !seen || reduced) return;
    const t = window.setTimeout(() => pick(active + 1), held ? TURN * 2.4 : TURN);
    return () => window.clearTimeout(t);
  }, [open, seen, active, held, reduced, pick]);

  /** Play the whole opening: scroll to the end of the section at film speed. */
  const play = () => {
    const sec = root.current;
    if (!sec) return;
    const from = window.scrollY;
    const r = sec.getBoundingClientRect();
    const to = r.top + from + r.height - window.innerHeight;
    const ms = 500 + 2500 * clamp((to - from) / Math.max(1, r.height - window.innerHeight));
    const t0 = performance.now();
    const stop = () => cancelAnimationFrame(glide.current);
    const opt = { passive: true, once: true } as const;
    window.addEventListener("wheel", stop, opt);
    window.addEventListener("touchstart", stop, opt);
    window.addEventListener("keydown", stop, opt);
    const step = (t: number) => {
      const k = clamp((t - t0) / ms);
      window.scrollTo({ top: lerp(from, to, k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2), behavior: "instant" as ScrollBehavior });
      if (k < 1) glide.current = requestAnimationFrame(step);
    };
    stop();
    glide.current = requestAnimationFrame(step);
  };

  const add = () => {
    if (added) return onOpenCart?.();
    onAddToCart?.({
      productId: "discovery-set",
      name: "SENTIRE Discovery Set (6 × 6ML)",
      price: DISCOVERY_PRICE,
      size: 36,
      quantity: 1,
      image: "/discovery/studio/box-front.jpg",
      img: "/discovery/studio/box-front.jpg",
      variantTitle: "6 × 6ML Travel Sprays (36ML Total)",
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 6000);
  };

  // swipe the vials on a phone
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const s = SCENTS[active];
  const shade = (i: number) => (el: HTMLElement | null) => {
    shades.current[i] = el;
  };

  return (
    <section
      ref={root}
      className={`ob${reduced ? " is-still" : ""}`}
      aria-label="The Discovery Set"
      data-open={open || undefined}
      style={{ ["--tint" as string]: s.tint }}
    >
      <style>{CSS}</style>
      <div
        ref={stage}
        className="ob-stage"
        onPointerDown={(e) => {
          swipe.current = e.pointerType === "mouse" ? null : { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          const a = swipe.current;
          swipe.current = null;
          if (!a || !open) return;
          const dx = e.clientX - a.x;
          if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(e.clientY - a.y) * 1.4) pick(active + (dx < 0 ? 1 : -1), true);
        }}
      >
        <div className="ob-room-wrap" aria-hidden="true">
          <i className="ob-room" style={{ background: room(SCENTS[before]) }} />
          <i key={active} className="ob-room in" style={{ background: room(s) }} />
          <i key={`b${active}`} className="ob-burst" style={{ background: `radial-gradient(closest-side,${s.room} 70%,transparent)` }} />
        </div>
        <div ref={warn} className="ob-warn" aria-hidden="true" />

        <h2 className="ob-sr">The Discovery Set: six perfumes in one black box</h2>
        <div className="ob-words" aria-hidden="true">
          {WORDS.map((w, i) => (
            <div
              key={w.a}
              ref={(el) => {
                words.current[i] = el;
              }}
              className={`ob-word${w.dark ? " dark" : ""}${w.b.length > 15 ? " long" : ""}`}
            >
              <span>{w.a}</span>
              <span>{w.b}</span>
            </div>
          ))}
        </div>

        <p key={`n${active}`} className="ob-name" aria-hidden="true">
          {s.label.split(" ").map((w, i) => (
            <span key={w} style={{ animationDelay: `${i * 70}ms` }}>
              {w}
            </span>
          ))}
        </p>

        <div className="ob-scene">
          <div ref={floor} className="ob-floor" />
          <div ref={beam} className="ob-beam" />
          <div ref={box} className="ob-box" onClick={open ? undefined : play}>
            {/* the case, below the cut */}
            <i className="f front" />
            <i className="f in-front" />
            <i className="f left body" />
            <i className="f in-left" />
            <i className="f right body" />
            <i className="f in-right" />
            <i className="f back body" />
            <i className="f in-back" />
            <i className="f base" />
            {/* the light on it */}
            <i className="f shade s-front" ref={shade(0)} />
            <i className="f shade s-left body" ref={shade(1)} />
            <i className="f shade s-right body" ref={shade(2)} />
            <i className="f shade s-back" ref={shade(3)} />
            <div ref={lid} className="ob-lid">
              <i className="f l-top" />
              <i className="f l-in-top" />
              <i className="f l-front" />
              <i className="f l-in-front" />
              <i className="f left lid" />
              <i className="f l-in-left" />
              <i className="f right lid" />
              <i className="f l-in-right" />
              <i className="f l-back" />
              <i className="f l-in-back" />
            </div>
          </div>
          {SCENTS.map((f, i) => (
            <button
              key={f.id}
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              ref={(el) => {
                vials.current[i] = el;
              }}
              className={`ob-vial${open && i === active ? " on" : ""}`}
              onClick={() => (open ? pick(i, true) : play())}
            >
              <img src={`${ART}/vial-${f.id}.webp?v=2`} width={200} height={1180} alt="" loading="lazy" decoding="async" draggable={false} />
            </button>
          ))}
        </div>

        <div className="ob-start">
          <button type="button" onClick={play} tabIndex={open ? -1 : 0}>
            Open the box
          </button>
        </div>

        <div ref={panel} className="ob-panel" {...(open ? {} : { inert: true })}>
          <div className="ob-tabs" role="group" aria-label="The six perfumes">
            {SCENTS.map((f, i) => (
              <button key={f.id} type="button" aria-pressed={i === active} aria-label={f.label} onClick={() => pick(i, true)}>
                <span>{f.label}</span>
              </button>
            ))}
          </div>
          <div className="ob-about" ref={about} key={`a${active}`}>
            <strong>{s.tagline}</strong>
            <p>
              Opens with {list(s.topNotes)}. <span>Settles into {list(s.baseNotes)}.</span>
            </p>
          </div>
          <div className="ob-buy">
            <p>
              <b>₹{DISCOVERY_PRICE}</b>
              <span>All six, 6 ml each</span>
            </p>
            <button type="button" className="ob-add" onClick={add}>
              {added ? "Added. View bag" : "Add the set"}
            </button>
            <button type="button" className="ob-more" onClick={onExplore}>
              See the full set
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

const room = (s: { room: string; deep: string }) => `radial-gradient(circle at 50% 46%, ${s.room} 0%, ${s.room} 22%, ${s.deep} 100%)`;

const px = (n: number) => `calc(${n}px * var(--s))`;
const pct = (n: number) => `${(n * 100).toFixed(2)}%`;
const VELVET = "#5a0d1b";
const bodyCut = (f: string, b: string) => `polygon(0 ${f},100% ${b},100% 100%,0 100%)`;
const lidCut = (f: string, b: string) => `polygon(0 0,100% 0,100% ${b},0 ${f})`;
const F = pct(SEAM_F);
const B = pct(SEAM_B);

const CSS = `
.ob{position:relative;height:270vh;height:270svh;background:#0e0b0f;color:#f6f1ea;--lime:#cbd42f;--head:152px;font-family:var(--font-sans)}
.ob.is-still{height:auto}
.ob-stage{position:sticky;top:0;height:100vh;height:100svh;min-height:560px;overflow:hidden;touch-action:pan-y;
  background:radial-gradient(circle at 50% 44%,#2b2429 0%,#151115 42%,#0a080b 78%)}
.ob.is-still .ob-stage{position:relative}
.ob:not(.is-near) .ob-stage{content-visibility:hidden}
.ob-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.ob-room-wrap{position:absolute;inset:0;opacity:0;transition:opacity .7s ease}
.ob[data-open] .ob-room-wrap{opacity:1}
.ob-room{position:absolute;inset:0}
.ob-room.in{animation:ob-room .7s ease .12s both}
@keyframes ob-room{from{opacity:0}to{opacity:1}}
.ob-burst{position:absolute;left:50%;top:46%;width:300px;height:300px;margin:-150px 0 0 -150px;border-radius:50%;animation:ob-burst .85s cubic-bezier(.3,.6,.3,1) both;will-change:transform}
@keyframes ob-burst{0%{transform:scale(.1);opacity:.95}60%{opacity:.8}100%{transform:scale(var(--cover,6));opacity:0}}
.ob-warn{position:absolute;left:50%;top:50%;width:300px;height:300px;border-radius:50%;background:var(--lime);visibility:hidden;will-change:transform}

.ob-words{position:absolute;inset:0}
.ob-word{position:absolute;inset:0;display:grid;grid-template-columns:1fr 1fr;align-items:center;padding:6vh 4vw 0;visibility:hidden;
  font-weight:800;font-stretch:118%;font-size:clamp(34px,4.5vw,86px);line-height:.98;letter-spacing:-.03em;text-wrap:balance}
.ob-word span{display:block;max-width:34vw;will-change:transform}
.ob-word span:last-child{justify-self:end;text-align:right}
.ob-word.dark{color:#12100c}

.ob-name{position:absolute;left:0;right:0;top:calc(var(--head) + 6px);margin:0;display:flex;justify-content:center;gap:.22em;pointer-events:none;
  font-weight:850;font-stretch:125%;font-size:min(12vw,25vh);line-height:.8;letter-spacing:-.05em;color:var(--tint);opacity:0;transition:opacity .4s;white-space:nowrap}
.ob[data-open] .ob-name{opacity:.94}
.ob-name span{display:block;animation:ob-name .75s cubic-bezier(.2,.85,.2,1) both}
@keyframes ob-name{from{transform:translateY(46%) scaleY(.55);opacity:0}to{transform:none;opacity:1}}

.ob-scene{position:absolute;inset:0;perspective:1300px;perspective-origin:50% 38%;transform-style:preserve-3d;pointer-events:none}
.ob-scene>*{position:absolute;left:50%;top:50%}
.ob-box{width:0;height:0;transform-style:preserve-3d;cursor:pointer;pointer-events:auto;will-change:transform}
.ob-lid{position:absolute;left:0;top:0;width:0;height:0;transform-style:preserve-3d;transform-origin:0 ${px(H * (SEAM_B - 0.5))} ${px(-D / 2)};will-change:transform}
.ob .f{position:absolute;display:block;backface-visibility:hidden;-webkit-backface-visibility:hidden;background-repeat:no-repeat}
.ob .front,.ob .l-front,.ob .s-front,.ob .in-front,.ob .l-in-front{left:${px(-W / 2)};width:${px(W)}}
.ob .front,.ob .s-front,.ob .in-front{top:${px(H * (SEAM_F - 0.5))};height:${px(H * (1 - SEAM_F))}}
.ob .front{background-image:url(${ART}/front.webp);background-size:100% ${px(H)};background-position:0 100%;transform:translateZ(${px(D / 2)})}
.ob .l-front,.ob .l-in-front{top:${px(-H / 2)};height:${px(H * SEAM_F)}}
.ob .l-front{background-image:url(${ART}/front.webp);background-size:100% ${px(H)};background-position:0 0;box-shadow:inset 0 -1px #000;transform:translateZ(${px(D / 2)})}
.ob .in-front,.ob .l-in-front{background:linear-gradient(#6f1424,${VELVET} 30%,#1c0408);transform:translateZ(${px(D / 2 - 3)}) rotateY(180deg)}
.ob .l-in-front{background:linear-gradient(#2a060c,${VELVET})}
.ob .left,.ob .right,.ob .s-left,.ob .s-right,.ob .in-left,.ob .in-right,.ob .l-in-left,.ob .l-in-right{left:${px(-D / 2)};top:${px(-H / 2)};width:${px(D)};height:${px(H)};background-size:100% 100%}
.ob .left{background-image:url(${ART}/left.webp)}
.ob .right{background-image:url(${ART}/right.webp)}
.ob .left,.ob .s-left{transform:rotateY(-90deg) translateZ(${px(W / 2)})}
.ob .right,.ob .s-right{transform:rotateY(90deg) translateZ(${px(W / 2)})}
.ob .in-left,.ob .l-in-left{transform:rotateY(90deg) translateZ(${px(-W / 2 + 3)})}
.ob .in-right,.ob .l-in-right{transform:rotateY(-90deg) translateZ(${px(-W / 2 + 3)})}
.ob .in-left,.ob .in-right{background:linear-gradient(${VELVET} 18%,#7a1829 32%,#1c0408 85%)}
.ob .l-in-left,.ob .l-in-right{background:linear-gradient(#2a060c,${VELVET} 30%)}
.ob .right.body,.ob .s-right.body{clip-path:${bodyCut(F, B)}}
.ob .left.body,.ob .s-left.body{clip-path:${bodyCut(B, F)}}
.ob .in-left{clip-path:${bodyCut(F, B)}}
.ob .in-right{clip-path:${bodyCut(B, F)}}
.ob .right.lid{clip-path:${lidCut(F, B)}}
.ob .left.lid{clip-path:${lidCut(B, F)}}
.ob .l-in-left{clip-path:${lidCut(F, B)}}
.ob .l-in-right{clip-path:${lidCut(B, F)}}
.ob .back,.ob .s-back,.ob .in-back,.ob .l-back,.ob .l-in-back{left:${px(-W / 2)};width:${px(W)}}
.ob .back,.ob .s-back,.ob .in-back{top:${px(H * (SEAM_B - 0.5))};height:${px(H * (1 - SEAM_B))}}
.ob .back,.ob .l-back{background-image:url(${ART}/back.webp);background-size:100% ${px(H)};background-position:0 100%;transform:rotateY(180deg) translateZ(${px(D / 2)})}
.ob .l-back,.ob .l-in-back{top:${px(-H / 2)};height:${px(H * SEAM_B)}}
.ob .l-back{background-position:0 0}
.ob .in-back,.ob .l-in-back{background:linear-gradient(#8d2033,${VELVET} 30%,#1c0408);transform:translateZ(${px(-D / 2 + 3)})}
.ob .l-in-back{background:${VELVET}}
.ob .base,.ob .l-top,.ob .l-in-top{left:${px(-W / 2)};top:${px(-D / 2)};width:${px(W)};height:${px(D)}}
.ob .base{background:#0b090a;transform:rotateX(-90deg) translateZ(${px(H / 2)})}
.ob .l-top{background:#1f1d1e url(${ART}/top.webp) center/100% 100%;transform:rotateX(90deg) translateZ(${px(H / 2)})}
.ob .l-in-top{background:radial-gradient(#7a1829,#3a0912);transform:rotateX(-90deg) translateZ(${px(-H / 2 + 3)})}
.ob:not(.is-ajar) .f[class*=in-],.ob.is-ajar .shade,.ob.is-ajar .back,.ob.is-ajar .l-back,.ob.is-ajar .base{display:none}
.ob.is-ajar .ob-words{opacity:0;transition:opacity .5s ease .55s}
.ob .shade{background:#000;opacity:0;pointer-events:none}
.ob .s-front{transform:translateZ(${px(D / 2 + 0.4)})}
.ob .s-left{transform:rotateY(-90deg) translateZ(${px(W / 2 + 0.4)})}
.ob .s-right{transform:rotateY(90deg) translateZ(${px(W / 2 + 0.4)})}
.ob .s-back{transform:rotateY(180deg) translateZ(${px(D / 2 + 0.4)})}
.ob-floor{width:${px(W * 2.1)};height:${px(64)};background:radial-gradient(closest-side,rgba(0,0,0,.75),rgba(0,0,0,0));pointer-events:none;transition:opacity .4s}
.ob.is-ajar .ob-floor{opacity:0}
.ob-beam{width:${px(W * 3)};height:${px(H * 1.9)};opacity:0;transform-origin:50% 72%;pointer-events:none;
  background:radial-gradient(ellipse 46% 70% at 50% 72%,rgba(255,224,160,.5),rgba(255,196,130,.16) 45%,rgba(255,190,120,0) 72%);
  -webkit-mask:linear-gradient(#000 72%,transparent);mask:linear-gradient(#000 72%,transparent)}

.ob-vial{width:calc(var(--vh) * ${VIAL_RATIO.toFixed(4)});height:var(--vh);padding:0;border:0;background:none;cursor:pointer;pointer-events:auto;visibility:hidden;will-change:transform;-webkit-tap-highlight-color:transparent}
.ob.is-ajar .ob-vial{visibility:visible}
.ob[data-open] .ob-vial{transition:transform .8s cubic-bezier(.25,1.2,.4,1)}
.ob-vial img{display:block;width:100%;height:100%;user-select:none;-webkit-user-drag:none}
.ob-vial.on img{animation:ob-sway 5s ease-in-out infinite alternate}
@keyframes ob-sway{from{transform:translateY(1.2%) rotate(-1deg)}to{transform:translateY(-1.2%) rotate(1.4deg)}}

.ob-start{position:absolute;left:0;right:0;bottom:max(5vh,28px);display:flex;justify-content:center;transition:opacity .35s,visibility .35s}
.ob[data-open] .ob-start,.ob.is-ajar .ob-start{opacity:0;visibility:hidden}
.ob-start button,.ob-add{border:0;border-radius:999px;background:var(--lime);color:#14120c;font-weight:750;font-size:16px;padding:16px 30px;cursor:pointer;transition:transform .2s,background .2s}
.ob-start button:hover,.ob-add:hover{background:#dfe84a}
.ob.is-lime .ob-start button{background:#14120c;color:var(--lime)}
.ob-start button:active,.ob-add:active{transform:scale(.97)}
.ob button:focus-visible{outline:2px solid #fff;outline-offset:3px}

.ob-panel{position:absolute;left:0;right:0;bottom:0;padding:60px 4vw max(3.4vh,22px);display:grid;grid-template-columns:1fr auto;grid-template-areas:"about buy" "tabs tabs";gap:26px 40px;align-items:end;
  opacity:0;visibility:hidden;transform:translateY(24px);transition:opacity .5s,transform .6s cubic-bezier(.2,.8,.2,1),visibility .5s;pointer-events:none;background:linear-gradient(rgba(8,5,8,0),rgba(8,5,8,.6))}
.ob[data-open] .ob-panel{opacity:1;visibility:visible;transform:none}
.ob-panel>*{pointer-events:auto}
.ob-tabs{grid-area:tabs;display:grid;grid-template-columns:repeat(6,1fr);gap:10px;margin-right:90px}
.ob-tabs button{position:relative;border:0;background:none;color:inherit;text-align:left;padding:0 0 4px;font-size:15px;font-weight:600;opacity:.66;cursor:pointer;transition:opacity .25s}
.ob-tabs button:hover,.ob-tabs button[aria-pressed=true]{opacity:1}
.ob-about{grid-area:about;max-width:33vw;animation:ob-in .5s ease both}
@keyframes ob-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.ob-about strong{display:block;font-size:clamp(19px,1.7vw,26px);font-weight:700;line-height:1.18;letter-spacing:-.01em}
.ob-about p{margin:10px 0 0;font-size:15px;line-height:1.5;color:rgba(255,255,255,.86)}
.ob-buy{grid-area:buy;display:flex;align-items:center;gap:14px 20px;flex-wrap:wrap;justify-content:flex-end;max-width:33vw}
.ob-buy p{margin:0;display:flex;flex-direction:column;line-height:1.2;flex-basis:100%;text-align:right}
.ob-buy b{font-size:clamp(28px,2.6vw,40px);font-weight:800;letter-spacing:-.02em}
.ob-buy span{font-size:14px;color:rgba(255,255,255,.86)}
.ob-more{border:0;background:none;color:inherit;font-size:15px;font-weight:600;text-decoration:underline;text-underline-offset:4px;cursor:pointer;padding:10px 0}

@media (max-width:819px){
  .ob{height:250vh;height:250svh;--head:136px}
  .ob-word{grid-template-columns:1fr;align-content:space-between;padding:calc(var(--head) + 4px) 20px calc(156px + env(safe-area-inset-bottom));font-size:min(10.2vw,6.4vh,66px);white-space:nowrap}
  .ob-word.long{font-size:min(8.1vw,6.4vh,66px)}
  .ob-word span,.ob-word span:last-child{max-width:none;justify-self:start;text-align:left}
  .ob-start{bottom:calc(86px + env(safe-area-inset-bottom))}
  .ob-name{top:calc(var(--head) + 4px);flex-direction:column;align-items:center;gap:0;font-size:min(17.5vw,13vh);line-height:.86}
  .ob-panel{grid-template-columns:1fr;grid-template-areas:"about" "buy";gap:14px;padding:70px 20px calc(100px + env(safe-area-inset-bottom));background:linear-gradient(rgba(8,5,8,0),rgba(8,5,8,.9) 26%,rgba(8,5,8,.94))}
  .ob-about{max-width:none;min-height:74px}
  .ob-about strong{font-size:19px}
  .ob-about p{margin-top:5px}
  .ob-about p span{display:none}
  .ob-buy{max-width:none;flex-wrap:nowrap;justify-content:space-between;padding-right:62px}
  .ob-buy p{flex-basis:auto;text-align:left}
  .ob-buy b{font-size:26px}
  .ob-buy span{font-size:13px;white-space:nowrap}
  .ob-add{flex:1;padding:15px 12px;white-space:nowrap}
  .ob-more{display:none}
  /* phones swipe or tap the vials; the names stay for screen readers */
  .ob-tabs{position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%)}
}
@media (min-width:560px) and (max-width:819px){.ob{--head:166px}.ob-panel{padding-bottom:calc(92px + env(safe-area-inset-bottom))}}
@media (prefers-reduced-motion:reduce){.ob *{animation:none!important;transition:none!important}}
`;
