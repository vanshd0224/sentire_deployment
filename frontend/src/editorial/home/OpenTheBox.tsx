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
 * are the real photographs. One frame loop writes transforms straight to the
 * DOM, only while the section is on screen and only until things settle.
 */

const ART = "/discovery/open";
const W = 205;
const H = 328;
const D = 148;
const SEAM_F = 0.285; // the lid's slanted cut: lower at the front,
const SEAM_B = 0.175; // higher at the hinge
const VIAL_RATIO = 200 / 1180;
const TURN = 3400; // ms each perfume holds the stage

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
  { a: "Six perfumes.", b: "One black box.", from: -1, to: 0.09 },
  { a: "Irresistibly", b: "rare.", from: 0.12, to: 0.22 },
  { a: "The coolest thing", b: "somebody can own.", from: 0.25, to: 0.36, dark: true },
  { a: "Just", b: "feel it.", from: 0.4, to: 0.55 },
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
  const wake = useRef<() => void>(() => {});
  const glide = useRef(0);
  const about = useRef<HTMLDivElement | null>(null);
  const panel = useRef<HTMLDivElement | null>(null);

  const [open, setOpen] = useState(false); // the vials are out: names, notes and the button are live
  const [active, setActive] = useState(0);
  const [before, setBefore] = useState(0);
  const [held, setHeld] = useState(0); // counts the reader's own picks; each restarts the clock
  const [seen, setSeen] = useState(false);
  const [added, setAdded] = useState(false);
  const now = useRef({ active: 0, open: false });
  now.current.active = active;

  const pick = useCallback((i: number, mine = false) => {
    const next = (i + SCENTS.length) % SCENTS.length;
    if (next !== now.current.active) {
      setBefore(now.current.active);
      setActive(next);
      now.current.active = next;
    }
    if (mine) setHeld((n) => n + 1);
    wake.current();
  }, []);

  // ── the frame loop ────────────────────────────────────────────────────────
  useEffect(() => {
    const sec = root.current;
    const st = stage.current;
    if (!sec || !st) return;
    let raf = 0;
    let last = 0;
    let visible = false;
    let vw = 0;
    let vh = 0;
    let S = 1;
    let phone = false;
    let big = 400; // a vial at its largest, which is how it is drawn: scaled down it stays sharp
    let midY = 0; // where the chosen vial stands, from the middle of the stage
    let top = 0;
    let span = 1;
    let p = reduced ? 1 : -1;
    let want = p;
    const lift = SCENTS.map(() => 0);
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

    const measure = () => {
      vw = st.clientWidth;
      vh = st.clientHeight;
      phone = vw < 820;
      S = Math.min((vw * (phone ? 0.46 : 0.2)) / W, (vh * (phone ? 0.38 : 0.48)) / H);
      st.style.setProperty("--s", S.toFixed(4));
      // the free room between the site header and the words under the vials
      const head = parseFloat(getComputedStyle(st).getPropertyValue("--head")) || 150;
      const foot = (panel.current?.offsetTop ?? vh * 0.7) + (about.current?.offsetTop ?? 0) - (phone ? 20 : 4);
      big = Math.min((foot - head - (phone ? 26 : 10)) / 1.11, 600);
      midY = foot - (big * 1.11) / 2 - vh / 2;
      st.style.setProperty("--vh", `${Math.round(big)}px`);
      const r = sec.getBoundingClientRect();
      top = r.top + window.scrollY;
      span = Math.max(1, r.height - window.innerHeight);
    };

    const scrolled = () => {
      if (!reduced) {
        // the page above can change height while its images load
        top = sec.getBoundingClientRect().top + window.scrollY;
        want = clamp((window.scrollY - top) / span, -0.15, 1);
      }
      start();
    };

    const draw = (dt: number) => {
      const k = 1 - Math.exp(-dt * 9);
      p += (want - p) * k;
      if (Math.abs(want - p) < 0.0004) p = want;
      mouse.x += (mouse.tx - mouse.x) * k * 0.6;
      mouse.y += (mouse.ty - mouse.y) * k * 0.6;
      let busy = p !== want || Math.abs(mouse.tx - mouse.x) + Math.abs(mouse.ty - mouse.y) > 0.004;

      const BH = H * S;
      const inBox = (0.79 * BH) / big; // a vial's scale while it is in the case
      const calm = 1 - part(p, 0.4, 0.5);

      // the case: turn it, tip it towards you, then let it sink under the vials
      const ry = track(p, [0, 0.06, 0.14, 0.2, 0.27, 0.34, 0.45], [24, 30, 74, 104, 172, 194, 360]) + mouse.x * (6 + 8 * calm);
      const tilt = track(p, [-0.1, 0.06, 0.4, 0.52, 0.78, 0.94], [-4, -9, -9, -30, -26, -17]) - mouse.y * 4;
      const by = vh * track(p, [0, 0.42, 0.54, 0.7, 0.94], phone ? [0.0, 0, 0.1, 0.16, 0.2] : [0.035, 0.035, 0.15, 0.24, 0.36]);
      const bs = track(p, [-0.15, 0.04, 0.5, 0.94], phone ? [0.8, 1, 1, 0.9] : [0.8, 1.1, 1.08, 1]);
      const bx = 0;
      if (box.current) box.current.style.transform = `translate3d(${bx}px,${by.toFixed(1)}px,0) rotateX(${tilt.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale3d(${bs.toFixed(3)},${bs.toFixed(3)},${bs.toFixed(3)})`;
      const lt = part(p, 0.47, 0.6);
      if (lid.current) lid.current.style.transform = `rotateX(${(lt ? 118 * back(lt) : 0).toFixed(2)}deg)`;
      // light: every side darkens as it turns away
      shades.current.forEach((el, i) => {
        if (!el) return;
        const n = [0, -90, 90, 180][i % 4];
        el.style.opacity = (0.66 * (1 - Math.max(0, Math.cos(((n + ry - 14) * Math.PI) / 180)))).toFixed(3);
      });
      const glow = ease(part(p, 0.48, 0.62));
      if (beam.current) {
        beam.current.style.opacity = (glow * lerp(1, 0.75, part(p, 0.8, 0.95))).toFixed(3);
        beam.current.style.transform = `translate(-50%,-72%) translate3d(0,${(by - 0.2 * BH * bs).toFixed(1)}px,-2px) scale(${lerp(0.5, 1, glow).toFixed(3)},${lerp(0.2, 1, glow).toFixed(3)})`;
      }
      if (floor.current) {
        floor.current.style.opacity = (1 - part(p, 0.44, 0.56)).toFixed(3);
        floor.current.style.transform = `translate(-50%,-50%) translate3d(0,${(by + BH * 0.53 * bs).toFixed(1)}px,0)`;
      }

      // the WARNING side floods the room with the print's own colour
      if (warn.current) {
        const f = ease(part(p, 0.2, 0.27)) * (1 - ease(part(p, 0.35, 0.42)));
        warn.current.style.transform = `translate(-50%,-50%) scale(${f.toFixed(4)})`;
        warn.current.style.visibility = f > 0.001 ? "visible" : "hidden";
        sec.classList.toggle("is-lime", f > 0.5);
        sec.classList.toggle("is-ajar", lt > 0);
      }
      words.current.forEach((el, i) => {
        if (!el) return;
        const w = WORDS[i];
        const inn = i ? ease(part(p, w.from, w.from + 0.045)) : 1;
        const out = ease(part(p, w.to, w.to + 0.035));
        const o = inn * (1 - out);
        el.style.visibility = o > 0.004 ? "visible" : "hidden";
        el.style.opacity = o.toFixed(3);
        const [a, b] = el.children as unknown as HTMLElement[];
        const dx = (1 - inn) * -vw * 0.12 + out * vw * 0.05;
        a.style.transform = `translate3d(${dx.toFixed(1)}px,0,0)`;
        b.style.transform = `translate3d(${(-dx).toFixed(1)}px,0,0)`;
      });

      // the vials
      const tr = (tilt * Math.PI) / 180;
      const small = phone ? 0.6 : 0.62;
      const ready = ease(part(p, 0.86, 0.96));
      const l = 1 - Math.exp(-dt * 7);
      const on = now.current.active;
      // the row: everyone gets one place, the chosen one gets more, all stay in view
      const wide = SCENTS.map((_, i) => 1 + (phone ? 0.95 : 1.15) * lift[i] * ready);
      const total = wide.reduce((a, b) => a + b, 0);
      const unit = Math.min((vw * (phone ? 0.89 : 0.72)) / total, phone ? 92 : 136);
      let edge = (-total * unit) / 2;
      const place = wide.map((w) => {
        const c = edge + (w * unit) / 2;
        edge += w * unit;
        return c;
      });
      SCENTS.forEach((_, i) => {
        const el = vials.current[i];
        if (!el) return;
        const goal = i === on ? 1 : 0;
        lift[i] += (goal - lift[i]) * (reduced ? 1 : l);
        if (Math.abs(goal - lift[i]) < 0.002) lift[i] = goal;
        else busy = true;
        // out of the case one after the other, the middle ones first
        const order = [4, 2, 0, 1, 3, 5][i];
        const t = part(p, 0.56 + order * 0.038, 0.69 + order * 0.038);
        const rise = ease(part(t, 0, 0.5));
        const fly = ease(part(t, 0.42, 1));
        el.style.visibility = lt > 0.05 ? "visible" : "hidden";
        // standing in the case, then straight up through its mouth
        const col = ((i % 3) - 1) * 60 * S * bs;
        const z0 = (i < 3 ? 32 : -30) * S * bs;
        const y0 = lerp(0.09, -0.72, rise) * BH * bs;
        const wx = bx + col;
        const wy = by + y0 * Math.cos(tr) - z0 * Math.sin(tr);
        const wz = y0 * Math.sin(tr) + z0 * Math.cos(tr);
        // then into the row
        const slot = i - 2.5;
        const a = lift[i] * ready;
        const x = place[i] * lerp(1, 0.9, a);
        const y = lerp(midY + slot * slot * vh * 0.0065, midY, a);
        const z = lerp(92, 130, a);
        const spin = Math.sin(fly * Math.PI) * (i % 2 ? 38 : -38);
        const rot = lerp(slot * 2.4, slot * 1.4 - 3, a) * fly + spin;
        const sc = lerp(inBox * bs, lerp(small, 1, a), fly);
        el.style.transform =
          `translate(-50%,-50%) translate3d(${lerp(wx, x + mouse.x * (a * 14 + 5), fly).toFixed(1)}px,${(lerp(wy, y, fly) - Math.sin(fly * Math.PI) * vh * 0.07).toFixed(1)}px,${lerp(wz, z, fly).toFixed(1)}px) ` +
          `rotateX(${(tilt * (1 - fly)).toFixed(2)}deg) rotateZ(${rot.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
      });

      const isOpen = p > 0.87;
      if (isOpen !== now.current.open) {
        now.current.open = isOpen;
        setOpen(isOpen);
      }
      return busy;
    };

    const tick = (t: number) => {
      raf = 0;
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
      last = t;
      if (draw(dt) && visible) raf = requestAnimationFrame(tick);
      else last = 0;
    };
    const start = () => {
      if (!raf && visible) raf = requestAnimationFrame(tick);
    };
    wake.current = start;

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || reduced) return;
      mouse.tx = (e.clientX / vw) * 2 - 1;
      mouse.ty = (e.clientY / vh) * 2 - 1;
      start();
    };
    const resize = () => {
      measure();
      scrolled();
    };
    measure();
    want = reduced ? 1 : clamp((window.scrollY - top) / span, -0.15, 1);
    p = want;
    draw(1);
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        setSeen(visible);
        if (visible) resize();
      },
      { rootMargin: "120px 0px" },
    );
    io.observe(sec);
    const ro = new ResizeObserver(resize);
    ro.observe(st);
    window.addEventListener("scroll", scrolled, { passive: true });
    st.addEventListener("pointermove", move);
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(glide.current);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("scroll", scrolled);
      st.removeEventListener("pointermove", move);
    };
  }, [reduced]);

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
    const ms = 1200 + 3600 * clamp((to - from) / Math.max(1, r.height - window.innerHeight));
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
      className={`ob${open ? " is-open" : ""}${reduced ? " is-still" : ""}`}
      aria-label="The Discovery Set"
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
          <i className="ob-room base" style={{ background: room(SCENTS[before]) }} />
          <i key={active} className="ob-room flood" style={{ background: room(s) }} />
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
              className={`ob-word${w.dark ? " dark" : ""}`}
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
              <img src={`${ART}/vial-${f.id}.webp`} width={200} height={1180} alt="" loading="lazy" decoding="async" draggable={false} />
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
                <i key={`${active}-${held}`} style={{ animationDuration: `${held ? TURN * 2.4 : TURN}ms` }} />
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

const room = (s: { room: string; deep: string }) => `radial-gradient(circle at 50% 46%, ${s.room} 0%, ${s.room} 12%, ${s.deep} 46%)`;

const px = (n: number) => `calc(${n}px * var(--s))`;
const pct = (n: number) => `${(n * 100).toFixed(2)}%`;
const VELVET = "#5a0d1b";
const bodyCut = (f: string, b: string) => `polygon(0 ${f},100% ${b},100% 100%,0 100%)`;
const lidCut = (f: string, b: string) => `polygon(0 0,100% 0,100% ${b},0 ${f})`;
const F = pct(SEAM_F);
const B = pct(SEAM_B);

const CSS = `
.ob{position:relative;height:380vh;height:380svh;background:#0e0b0f;color:#f6f1ea;--lime:#cbd42f;--head:152px;font-family:var(--font-sans)}
.ob.is-still{height:auto}
.ob-stage{position:sticky;top:0;height:100vh;height:100svh;min-height:560px;overflow:hidden;touch-action:pan-y;
  background:radial-gradient(circle at 50% 44%,#2b2429 0%,#151115 42%,#0a080b 78%)}
.ob.is-still .ob-stage{position:relative}
.ob-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.ob-room-wrap{position:absolute;inset:0;opacity:0;transition:opacity .7s ease}
.ob.is-open .ob-room-wrap{opacity:1}
.ob-room{position:absolute;left:50%;top:46%;width:240vmax;height:240vmax;margin:-120vmax 0 0 -120vmax;border-radius:50%}
.ob-room.flood{animation:ob-flood 1s cubic-bezier(.3,.7,.15,1) both}
@keyframes ob-flood{from{transform:scale(0)}to{transform:scale(1)}}
.ob-warn{position:absolute;left:50%;top:50%;width:150vmax;height:150vmax;border-radius:50%;background:var(--lime);visibility:hidden}

.ob-words{position:absolute;inset:0}
.ob-word{position:absolute;inset:0;display:grid;grid-template-columns:1fr 1fr;align-items:center;padding:6vh 4vw 0;visibility:hidden;
  font-weight:800;font-stretch:118%;font-size:clamp(34px,4.5vw,86px);line-height:.98;letter-spacing:-.03em;text-wrap:balance}
.ob-word span{display:block;max-width:34vw;will-change:transform}
.ob-word span:last-child{justify-self:end;text-align:right}
.ob-word.dark{color:#12100c}

.ob-name{position:absolute;left:0;right:0;top:calc(var(--head) + 6px);margin:0;display:flex;justify-content:center;gap:.22em;pointer-events:none;
  font-weight:850;font-stretch:125%;font-size:min(12vw,25vh);line-height:.8;letter-spacing:-.05em;color:var(--tint);opacity:0;transition:opacity .4s;white-space:nowrap}
.ob.is-open .ob-name{opacity:.94}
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
.ob .l-front,.ob .l-in-front{top:${px(-H / 2)};height:${px(H * SEAM_F - 1.2)}}
.ob .l-front{background-image:url(${ART}/front.webp);background-size:100% ${px(H)};background-position:0 0;transform:translateZ(${px(D / 2)})}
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
.ob .right.lid{clip-path:${lidCut(pct(SEAM_F - 0.004), pct(SEAM_B - 0.004))}}
.ob .left.lid{clip-path:${lidCut(pct(SEAM_B - 0.004), pct(SEAM_F - 0.004))}}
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
.ob:not(.is-ajar) [class*=in-]{background:#030203}
.ob .shade{background:#000;opacity:0;pointer-events:none}
.ob .s-front{transform:translateZ(${px(D / 2 + 0.4)})}
.ob .s-left{transform:rotateY(-90deg) translateZ(${px(W / 2 + 0.4)})}
.ob .s-right{transform:rotateY(90deg) translateZ(${px(W / 2 + 0.4)})}
.ob .s-back{transform:rotateY(180deg) translateZ(${px(D / 2 + 0.4)})}
.ob-floor{width:${px(W * 2.1)};height:${px(64)};background:radial-gradient(closest-side,rgba(0,0,0,.75),rgba(0,0,0,0));pointer-events:none}
.ob-beam{width:${px(W * 3)};height:${px(H * 1.9)};opacity:0;transform-origin:50% 72%;pointer-events:none;
  background:radial-gradient(ellipse 46% 70% at 50% 72%,rgba(255,224,160,.5),rgba(255,196,130,.16) 45%,rgba(255,190,120,0) 72%);
  -webkit-mask:linear-gradient(#000 72%,transparent);mask:linear-gradient(#000 72%,transparent)}

.ob-vial{width:calc(var(--vh) * ${VIAL_RATIO.toFixed(4)});height:var(--vh);padding:0;border:0;background:none;cursor:pointer;pointer-events:auto;visibility:hidden;will-change:transform;-webkit-tap-highlight-color:transparent}
.ob-vial img{display:block;width:100%;height:100%;user-select:none;-webkit-user-drag:none}
.ob-vial.on img{animation:ob-sway 5s ease-in-out infinite alternate}
@keyframes ob-sway{from{transform:translateY(1.2%) rotate(-1deg)}to{transform:translateY(-1.2%) rotate(1.4deg)}}

.ob-start{position:absolute;left:0;right:0;bottom:max(5vh,28px);display:flex;justify-content:center;transition:opacity .35s,visibility .35s}
.ob.is-open .ob-start,.ob.is-ajar .ob-start{opacity:0;visibility:hidden}
.ob-start button,.ob-add{border:0;border-radius:999px;background:var(--lime);color:#14120c;font-weight:750;font-size:16px;padding:16px 30px;cursor:pointer;transition:transform .2s,background .2s}
.ob-start button:hover,.ob-add:hover{background:#dfe84a}
.ob.is-lime .ob-start button{background:#14120c;color:var(--lime)}
.ob-start button:active,.ob-add:active{transform:scale(.97)}
.ob button:focus-visible{outline:2px solid #fff;outline-offset:3px}

.ob-panel{position:absolute;left:0;right:0;bottom:0;padding:60px 4vw max(3.4vh,22px);display:grid;grid-template-columns:1fr auto;grid-template-areas:"about buy" "tabs tabs";gap:26px 40px;align-items:end;
  opacity:0;visibility:hidden;transform:translateY(24px);transition:opacity .5s,transform .6s cubic-bezier(.2,.8,.2,1),visibility .5s;pointer-events:none;background:linear-gradient(rgba(8,5,8,0),rgba(8,5,8,.6))}
.ob.is-open .ob-panel{opacity:1;visibility:visible;transform:none}
.ob-panel>*{pointer-events:auto}
.ob-tabs{grid-area:tabs;display:grid;grid-template-columns:repeat(6,1fr);gap:10px;margin-right:90px}
.ob-tabs button{position:relative;border:0;background:none;color:inherit;text-align:left;padding:0 0 11px;font-size:15px;font-weight:600;opacity:.66;cursor:pointer;transition:opacity .25s}
.ob-tabs button:hover,.ob-tabs button[aria-pressed=true]{opacity:1}
.ob-tabs button::after,.ob-tabs i{content:"";position:absolute;left:0;right:0;bottom:0;height:2px;background:rgba(255,255,255,.28)}
.ob-tabs i{display:none;z-index:1;background:#fff;transform-origin:0 50%}
.ob.is-open .ob-tabs button[aria-pressed=true] i{display:block;animation:ob-clock linear both}
@keyframes ob-clock{from{transform:scaleX(0)}to{transform:scaleX(1)}}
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
  .ob{height:330vh;height:330svh;--head:136px}
  .ob-word{grid-template-columns:1fr;align-content:space-between;padding:calc(var(--head) + 4px) 20px 168px;font-size:clamp(36px,11vw,66px)}
  .ob-word span,.ob-word span:last-child{max-width:none;justify-self:start;text-align:left}
  .ob-start{bottom:calc(86px + env(safe-area-inset-bottom))}
  .ob-name{top:calc(var(--head) + 4px);flex-direction:column;align-items:center;gap:0;font-size:min(17.5vw,13vh);line-height:.86}
  .ob-panel{grid-template-columns:1fr;grid-template-areas:"about" "buy" "tabs";gap:14px;padding:70px 20px calc(80px + env(safe-area-inset-bottom));background:linear-gradient(rgba(8,5,8,0),rgba(8,5,8,.9) 26%,rgba(8,5,8,.94))}
  .ob-about{max-width:none;min-height:74px}
  .ob-about strong{font-size:19px}
  .ob-about p{margin-top:5px}
  .ob-about p span{display:none}
  .ob-buy{max-width:none;flex-wrap:nowrap;justify-content:space-between}
  .ob-buy p{flex-basis:auto;text-align:left}
  .ob-buy b{font-size:26px}
  .ob-buy span{font-size:13px;white-space:nowrap}
  .ob-add{flex:1;padding:15px 12px;white-space:nowrap}
  .ob-more{display:none}
  .ob-tabs{gap:6px;margin:0 62px}
  .ob-tabs button{padding:12px 0}
  .ob-tabs button::after,.ob-tabs i{bottom:10px;height:3px;border-radius:2px}
  .ob-tabs span{display:none}
}
@media (min-width:560px) and (max-width:819px){.ob{--head:166px}.ob-tabs{margin:0 96px}.ob-panel{padding-bottom:calc(92px + env(safe-area-inset-bottom))}}
@media (prefers-reduced-motion:reduce){.ob *{animation:none!important;transition:none!important}}
`;
