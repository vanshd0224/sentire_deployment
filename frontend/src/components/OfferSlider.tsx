import { useEffect, useRef, useState, type ReactNode } from "react";
import { OFFER_POSTERS, OFFERS_ON } from "../utils/offers";

/**
 * The Christmas offers as posters that slide on their own every few seconds.
 * Photos from /xmas/offers; the words are set here so prices stay exact.
 * Swipe or tap the dots; it pauses while you hover or touch it.
 */
export default function OfferSlider({ onShop, lead }: { onShop?: (offerId: string) => void; lead?: ReactNode }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const touch = useRef<number | null>(null);
  const off = lead ? 1 : 0; // the lead slide comes first
  const n = OFFER_POSTERS.length + off;

  useEffect(() => {
    if (paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setTimeout(() => setI((x) => (x + 1) % n), i === 0 && lead ? 7000 : 6000);
    return () => window.clearTimeout(t);
  }, [i, paused, n, lead]);

  if (!OFFERS_ON) return null;
  const go = (d: number) => setI((x) => (x + d + n) % n);

  return (
    <section
      className="os"
      aria-roledescription="carousel"
      aria-label="Christmas offers"
      onTouchStart={(e) => {
        touch.current = e.touches[0].clientX;
        setPaused(true);
      }}
      onTouchEnd={(e) => {
        const s = touch.current;
        touch.current = null;
        setPaused(false);
        if (s == null) return;
        const dx = e.changedTouches[0].clientX - s;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
      }}
    >
      <style>{CSS}</style>
      {lead && (
        <article className={`os-slide os-lead ${i === 0 ? "on" : ""}`} aria-hidden={i !== 0}>
          {lead}
        </article>
      )}
      {OFFER_POSTERS.map((p, j) => { const k = j + off; return (
        <article
          key={p.id}
          className={`os-slide ${k === i ? "on" : ""}`}
          aria-hidden={k !== i}
          style={{ ["--tint" as string]: p.tint, ["--acc" as string]: p.accent }}
        >
          <picture>
            <source media="(max-width: 540px)" srcSet={`/xmas/offers/${p.id}-tall.webp`} />
            <img src={`/xmas/offers/${p.id}-wide.webp`} alt="" loading={k === 0 ? "eager" : "lazy"} />
          </picture>
          <div className="os-shade" />
          <div className="os-copy">
            <span className="os-kicker">✦ {p.kicker}</span>
            <h3>
              <span>{p.title}</span>
              <em>{p.price}</em>
            </h3>
            <p>{p.sub}</p>
            <button type="button" className="os-cta" tabIndex={k === i ? 0 : -1} onClick={() => onShop?.(p.id)}>
              {p.cta} <span aria-hidden>→</span>
            </button>
          </div>
          <span className="os-tag" aria-hidden>
            Christmas
            <br />
            offer
          </span>
        </article>
      ); })}
      <div className="os-dots">
        {Array.from({ length: n }, (_, k) => (
          <button key={k} aria-label={`Offer ${k + 1}`} className={k === i ? "on" : ""} onClick={() => setI(k)}>
            {k === i && !paused && <i key={i} style={lead && k === 0 ? { animationDuration: "7s" } : undefined} />}
          </button>
        ))}
      </div>
      <button className="os-arrow l" aria-label="Previous offer" onClick={() => go(-1)}>‹</button>
      <button className="os-arrow r" aria-label="Next offer" onClick={() => go(1)}>›</button>
    </section>
  );
}

const CSS = `
.os { position:relative; overflow:hidden; width:100%; aspect-ratio: 16 / 9; min-height: 420px; max-height: calc(100svh - 110px); background:#0b0b0d; isolation:isolate; }
@media (max-width: 767px) { .os { height: 600px; aspect-ratio: auto; max-height: none; } }
@media (max-width: 540px) { .os { height: auto; aspect-ratio: 9 / 15.4; min-height: 600px; } }
.os-slide { position:absolute; inset:0; opacity:0; visibility:hidden; transition: opacity .9s ease, visibility 0s .9s; }
.os-slide.on { opacity:1; visibility:visible; transition: opacity .9s ease; z-index:1; }
.os-slide > picture img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position: right 40%; }
.os-slide.on > picture img { animation: osZoom 6s ease-out both; }
@media (max-width: 540px) { .os-slide > picture img { object-position: center bottom; } }
.os-shade { position:absolute; inset:0; background: linear-gradient(90deg, var(--tint) 0%, color-mix(in srgb, var(--tint) 75%, transparent) 30%, transparent 58%); }
@media (max-width: 767px) { .os-shade { background: linear-gradient(180deg, var(--tint) 0%, color-mix(in srgb, var(--tint) 70%, transparent) 38%, transparent 62%); } }
.os-copy { position:absolute; left: clamp(20px, 6vw, 96px); top:50%; transform: translateY(-50%); max-width: min(560px, 46vw); color:#fff; }
@media (max-width: 767px) { .os-copy { left:20px; right:20px; top: 52px; transform:none; max-width:none; } }
.os-copy > * { opacity:0; transform: translateY(18px); }
.os-slide.on .os-copy > * { animation: osUp .7s cubic-bezier(.2,.9,.25,1) both; }
.os-slide.on .os-copy > *:nth-child(2) { animation-delay: .12s; }
.os-slide.on .os-copy > *:nth-child(3) { animation-delay: .24s; }
.os-slide.on .os-copy > *:nth-child(4) { animation-delay: .36s; }
.os-kicker { display:inline-block; font-size:11px; letter-spacing:.18em; text-transform:uppercase; font-weight:700; color: var(--acc);
  padding: 6px 12px; border:1px solid color-mix(in srgb, var(--acc) 55%, transparent); border-radius:999px; background: rgba(0,0,0,.18); }
.os-copy h3 { margin: 14px 0 10px; font-family: var(--font-display); line-height:.95; letter-spacing:-.035em; font-weight:800; }
.os-copy h3 span { display:block; font-size: clamp(36px, 4.2vw, 68px); }
.os-copy h3 em { display:block; font-style:normal; font-size: clamp(28px, 3.3vw, 52px); color: var(--acc);
  text-shadow: 0 2px 24px color-mix(in srgb, var(--acc) 35%, transparent); }
.os-copy p { margin:0 0 20px; font-size: clamp(13px, 1.15vw, 16px); line-height:1.5; color: rgba(255,255,255,.85); max-width: 40ch; }
.os-cta { display:inline-flex; align-items:center; gap:10px; padding: 14px 24px; border-radius:999px; border:0; cursor:pointer;
  font-size: 13px; font-weight:800; letter-spacing:.06em; text-transform:uppercase; color:#1a1206;
  background: linear-gradient(90deg, #c9a24a, #f5d68a 50%, #c9a24a); position:relative; overflow:hidden;
  box-shadow: 0 10px 28px rgba(0,0,0,.35); transition: transform .2s; }
.os-cta:hover { transform: translateY(-2px); }
.os-cta span { transition: transform .2s; } .os-cta:hover span { transform: translateX(4px); }
@media (max-width: 767px) { .os-copy h3 { margin: 10px 0 6px; } .os-copy p { margin-bottom: 14px; font-size: 12.5px; } .os-cta { padding: 11px 18px; font-size: 11.5px; } }
.os-tag { position:absolute; right: clamp(16px, 3vw, 40px); top: clamp(16px, 3vw, 36px); width: 74px; height: 74px; border-radius:50%;
  display:grid; place-items:center; text-align:center; font-size:10px; line-height:1.1; letter-spacing:.12em; text-transform:uppercase; font-weight:800;
  color:#1a1206; background: radial-gradient(circle at 35% 30%, #fff3c4, #d9b45a 60%, #a8822e); box-shadow: 0 8px 20px rgba(0,0,0,.35);
  transform: rotate(12deg); }
.os-slide.on .os-tag { animation: osSwing 3s ease-in-out infinite; }
@media (max-width: 767px) { .os-tag { display:none; } }
.os-dots { position:absolute; z-index:3; left:50%; bottom: 16px; transform:translateX(-50%); display:flex; gap:8px; }
.os-dots button { position:relative; width: 26px; height: 4px; min-width:0 !important; min-height:0 !important; box-sizing:content-box; border-radius: 4px; border:0; padding:0; cursor:pointer; overflow:hidden; background: rgba(255,255,255,.35); }
.os-dots button.on { width: 46px; background: rgba(255,255,255,.35); }
.os-dots i { position:absolute; inset:0; background:#f5d68a; transform-origin:left; animation: osBar 6s linear both; }
.os-arrow { position:absolute; z-index:3; top:50%; transform:translateY(-50%); width:44px; height:44px; border-radius:50%; border:1px solid rgba(255,255,255,.3);
  background: rgba(0,0,0,.45); color:#fff; font-size:24px; line-height:1; cursor:pointer; }
.os-arrow.l { left: 14px; } .os-arrow.r { right: 14px; }
@media (max-width: 767px) { .os-arrow { display:none; } }
@keyframes osZoom { from { transform: scale(1.03); } to { transform: scale(1); } }
@keyframes osUp { to { opacity:1; transform:none; } }
/* the glint is its own strip sliding across, so the button is never repainted */
.os-cta::after { content:''; position:absolute; inset:0; background: linear-gradient(100deg, transparent 30%, rgba(255,255,255,.55) 50%, transparent 70%); transform: translateX(-110%); }
.os-slide.on .os-cta::after { animation: osShine 3.5s ease-in-out infinite; }
@keyframes osShine { 0%,35% { transform: translateX(-110%); } 80%,100% { transform: translateX(110%); } }
.os-lead:not(.on) :is(.gift,.stamp) { animation: none; }
@keyframes osBar { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes osSwing { 0%,100% { transform: rotate(12deg); } 50% { transform: rotate(-4deg); } }
@media (prefers-reduced-motion: reduce) { .os * { animation: none !important; } .os-copy > * { opacity:1; transform:none; } }
`;
