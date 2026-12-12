import { useState } from "react";
import { ALL_PERFUMES } from "../data/perfumes";
import { DISCOVERY_PRICE, HIGH_MIN, OFFERS_ON } from "../utils/offers";

/**
 * Christmas: the headline offer, set big. Two of the luxe 50 ml bottles plus
 * the Discovery Set, free. Add the bottles right here; the bag then offers
 * the set at ₹0.
 */
export default function FreeDiscoveryOffer({
  onAddToCart,
  onOpenCart,
  onDiscovery,
  asSlide = false,
}: {
  onAddToCart?: (item: any, size?: number, price?: number) => void;
  onOpenCart?: () => void;
  onDiscovery?: () => void;
  /** set as the first slide of the offers slider */
  asSlide?: boolean;
}) {
  const luxe = ALL_PERFUMES.filter((p) => (p.prices?.[50] ?? 0) >= HIGH_MIN);
  const [picked, setPicked] = useState<string[]>([]);
  if (!OFFERS_ON || luxe.length < 2) return null;

  const add = (p: (typeof luxe)[number]) => {
    const price = p.prices?.[50] ?? 0;
    const image = p.sizeImages?.[50]?.[0] ?? p.img;
    onAddToCart?.({ productId: p.id, id: p.id, name: p.name, price, image, img: image, size: 50 }, 50, price);
    setPicked((x) => [...x, p.id]);
  };
  const n = picked.length;

  return (
    <section className={`fdo${asSlide ? " fdo-slide" : ""}`} aria-label="Buy 2, get the Discovery Set free">
      <style>{CSS}</style>
      <div className="fdo-in">
        <div className="fdo-copy">
          <span className="fdo-kick">🎁 Santa's biggest gift</span>
          <h2>
            Buy any 2.
            <br />
            <em>Get the Discovery Set free.</em>
          </h2>
          <p>
            Pick two of our luxe 50 ml extraits and we add all six scents of the Discovery Set to the box, free.
            <b> Worth ₹{DISCOVERY_PRICE}.</b>
          </p>
          <div className="fdo-eq" aria-hidden>
            <span className="b">50 ml</span>
            <span>+</span>
            <span className="b">50 ml</span>
            <span>=</span>
            <span className="g">
              Discovery Set <s>₹{DISCOVERY_PRICE}</s> FREE
            </span>
          </div>
          <div className="fdo-progress" aria-live="polite">
            {n === 0 && "Pick your first bottle →"}
            {n === 1 && "One more and the Discovery Set is yours, free 🎄"}
            {n >= 2 && (
              <>
                Unlocked! Your Discovery Set is free.{" "}
                <button type="button" onClick={onOpenCart}>
                  Open bag to claim →
                </button>
              </>
            )}
          </div>
          <button type="button" className="fdo-link" onClick={onDiscovery}>
            What's in the Discovery Set?
          </button>
        </div>

        <div className="fdo-visual" aria-hidden>
          <span className="glow" />
          <span className="gift">
            <img className="box" src="/xmas/offers/disc-box.webp" alt="" loading="lazy" />
            <span className="ribbon v" />
            <span className="ribbon h" />
          </span>
          <span className="stamp">
            FREE
            <small>worth ₹{DISCOVERY_PRICE}</small>
          </span>
        </div>

        <ul className="fdo-pick">
          {luxe.map((p) => {
            const price = p.prices?.[50] ?? 0;
            const mrp = p.mrps?.[50];
            const got = picked.filter((x) => x === p.id).length;
            return (
              <li key={p.id}>
                <img src={p.sizeImages?.[50]?.[0] ?? p.img} alt="" loading="lazy" />
                <div>
                  <b>{p.name}</b>
                  <span>
                    ₹{price.toLocaleString("en-IN")}
                    {mrp && mrp > price && <s>₹{mrp.toLocaleString("en-IN")}</s>}
                  </span>
                </div>
                <button type="button" onClick={() => add(p)} aria-label={`Add ${p.name} 50 ml to bag`}>
                  {got ? `Added ×${got}` : "Add"}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

const CSS = `
.fdo { position:relative; overflow:hidden; color:#fff; padding: clamp(36px, 6vw, 80px) 0;
  background: radial-gradient(80% 120% at 80% 30%, #b3182f 0%, #7d0f1f 45%, #3d0610 100%); }
.fdo::before { content:''; position:absolute; inset:0; pointer-events:none; opacity:.25;
  background-image: radial-gradient(#f5d68a 1px, transparent 1.5px); background-size: 26px 26px; }
.fdo-in { position:relative; max-width:1280px; margin:0 auto; padding: 0 clamp(18px, 4vw, 56px);
  display:grid; grid-template-columns: 1.1fr .9fr; grid-template-areas: "copy visual" "pick pick"; gap: 28px 40px; align-items:center; }
@media (max-width: 860px) { .fdo-in { grid-template-columns: 1fr; grid-template-areas: "visual" "copy" "pick"; } }
.fdo-copy { grid-area: copy; }
.fdo-kick { display:inline-block; font-size:11px; letter-spacing:.16em; text-transform:uppercase; font-weight:800; color:#1a1206;
  background: linear-gradient(90deg,#c9a24a,#f5d68a,#c9a24a); padding:6px 12px; border-radius:999px; }
.fdo h2 { margin: 14px 0 12px; font-family: var(--font-display); font-weight:800; letter-spacing:-.035em; line-height:.98;
  font-size: clamp(34px, 5vw, 68px); }
.fdo h2 em { font-style:normal; color:#f5d68a; }
.fdo p { margin:0; max-width: 46ch; font-size: clamp(14px, 1.2vw, 16.5px); line-height:1.55; color: rgba(255,255,255,.85); }
.fdo p b { color:#fff; }
.fdo-eq { margin-top:18px; display:flex; flex-wrap:wrap; align-items:center; gap:8px; font-weight:800; font-size:14px; }
.fdo-eq .b { padding:6px 12px; border-radius:8px; background: rgba(255,255,255,.12); border:1px solid rgba(255,255,255,.25); }
.fdo-eq .g { padding:6px 12px; border-radius:8px; color:#1a1206; background: linear-gradient(90deg,#c9a24a,#f5d68a); }
.fdo-eq s { opacity:.6; font-weight:600; margin: 0 4px; }
.fdo-progress { margin-top:16px; font-weight:700; color:#ffe9a8; font-size:14px; }
.fdo-progress button { margin-left:6px; color:#1a1206; background:#f5d68a; border:0; border-radius:999px; padding:6px 12px; font-weight:800; cursor:pointer; }
.fdo-link { margin-top:10px; background:none; border:0; padding:0; color: rgba(255,255,255,.75); text-decoration: underline; cursor:pointer; font-size:13px; }
.fdo-visual { grid-area: visual; position:relative; justify-self:center; width: min(340px, 70vw); aspect-ratio: 1; display:grid; place-items:center; }
.fdo-visual .glow { position:absolute; inset:4%; border-radius:50%; background: radial-gradient(closest-side, rgba(255,214,120,.5), transparent); }
.fdo-visual .gift { position:relative; height: 82%; aspect-ratio: 217 / 337; animation: fdoFloat 4s ease-in-out infinite; }
.fdo-visual .box { width:100%; height:100%; object-fit:contain; display:block; filter: drop-shadow(0 26px 34px rgba(0,0,0,.55)); }
.fdo-visual .ribbon { position:absolute; background: linear-gradient(90deg,#b8903a,#f5d68a,#b8903a); box-shadow: 0 2px 6px rgba(0,0,0,.35); }
.fdo-visual .ribbon.v { left:calc(50% - 7%); width:14%; top:0; bottom:0; }
.fdo-visual .ribbon.h { top:calc(62% - 4.5%); height:9%; left:0; right:0; background: linear-gradient(180deg,#b8903a,#f5d68a,#b8903a); }
.fdo-visual .bow { position:absolute; left:50%; top:-9%; width:62%; aspect-ratio: 2 / 1; transform:translateX(-50%);
  background:
    radial-gradient(closest-side, #f5d68a 70%, transparent 72%) 50% 70% / 26% 52% no-repeat,
    radial-gradient(ellipse at 100% 60%, transparent 34%, #e6c26a 36%, #b8903a 62%, transparent 64%) 0 0 / 50% 100% no-repeat,
    radial-gradient(ellipse at 0% 60%, transparent 34%, #e6c26a 36%, #b8903a 62%, transparent 64%) 100% 0 / 50% 100% no-repeat;
  filter: drop-shadow(0 3px 4px rgba(0,0,0,.35)); }
.fdo-visual .stamp { position:absolute; right:0; top:4%; z-index:2; width: 112px; height:112px; border-radius:50%; display:grid; place-content:center;
  text-align:center; font-family: var(--font-display); font-weight:900; font-size:30px; letter-spacing:.02em; color:#7d0f1f; line-height:1;
  background: radial-gradient(circle at 35% 30%, #fff6cf, #f1cf74 60%, #c99a3c); box-shadow: 0 10px 30px rgba(0,0,0,.4), 0 0 0 6px rgba(245,214,138,.3);
  transform: rotate(14deg); animation: fdoStamp 2.4s ease-in-out infinite; }
.fdo-visual .stamp small { display:block; font-family: var(--font-sans); font-size:10px; font-weight:800; letter-spacing:.1em; text-transform:uppercase; margin-top:4px; }
.fdo-pick { grid-area: pick; list-style:none; margin:0; padding:0; display:grid; grid-template-columns: repeat(4, 1fr); gap:12px; }
@media (max-width: 860px) { .fdo-pick { grid-template-columns: 1fr 1fr; } }
.fdo-pick li { display:flex; align-items:center; gap:10px; padding:10px; border-radius:14px; background: rgba(255,255,255,.1); border:1px solid rgba(255,255,255,.18); }
.fdo-pick img { width:54px; height:54px; border-radius:10px; object-fit:cover; flex:none; }
.fdo-pick div { flex:1; min-width:0; display:flex; flex-direction:column; }
.fdo-pick b { font-size:14px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.fdo-pick span { font-size:12.5px; color:#ffe9a8; } .fdo-pick s { margin-left:6px; color: rgba(255,255,255,.5); font-size:11px; }
.fdo-pick button { flex:none; border:0; border-radius:999px; padding:8px 14px; font-weight:800; font-size:12px; cursor:pointer; color:#1a1206;
  background: linear-gradient(90deg,#c9a24a,#f5d68a); }
@media (max-width: 520px) { .fdo-pick li { flex-wrap:wrap; } .fdo-pick button { width:100%; } .fdo-pick img { width:44px; height:44px; } }
@keyframes fdoFloat { 50% { transform: translateY(-8px); } }
@keyframes fdoStamp { 0%,100% { transform: rotate(14deg) scale(1); } 50% { transform: rotate(8deg) scale(1.07); } }
@media (prefers-reduced-motion: reduce) { .fdo * { animation:none !important; } }

/* as a slide: fills the slider, picks under the words, the gift on the right */
.fdo-slide { position:absolute; inset:0; padding: 0; display:flex; align-items:center; }
.fdo-slide .fdo-in { width:100%; grid-template-columns: 1.15fr .85fr; grid-template-areas: "copy visual" "pick visual"; gap: 16px 32px; }
.fdo-slide h2 { font-size: clamp(32px, 3.6vw, 58px); margin: 10px 0 8px; }
.fdo-slide .fdo-eq { margin-top:12px; }
.fdo-slide .fdo-progress { margin-top:10px; }
.fdo-slide .fdo-pick { grid-template-columns: 1fr 1fr; gap:8px; }
.fdo-slide .fdo-pick li { padding:7px 8px; }
.fdo-slide .fdo-pick img { width:40px; height:40px; }
.fdo-slide .fdo-visual { width: min(330px, 30vw); }
@media (max-width: 860px) {
  .fdo-slide { align-items:flex-start; padding-top: 72px; }
  .fdo-slide .fdo-in { box-sizing:border-box; max-width:100%; padding: 0 16px; grid-template-columns: minmax(0,1fr); grid-template-areas: "copy" "pick" "visual"; gap: 12px; }
  .fdo-slide .fdo-visual { width: 150px; height: 150px; aspect-ratio:auto; align-self:start; }
  .fdo-slide .fdo-pick img { display:none; }
  .fdo-slide .fdo-visual .stamp { width:64px; height:64px; font-size:16px; right:-14px; }
  .fdo-slide .fdo-visual .stamp small { font-size:7px; }
  .fdo-slide .fdo-kick { font-size:10px; }
  .fdo-slide h2 { font-size: 30px; }
  .fdo-slide p { font-size:13px; }
  .fdo-slide .fdo-eq { font-size:12px; gap:5px; flex-wrap:wrap; } .fdo-slide .fdo-eq span { padding:4px 8px; }
  .fdo-slide .fdo-link { display:none; }
  .fdo-slide .fdo-pick { grid-template-columns: minmax(0,1fr) minmax(0,1fr); }
  .fdo-slide .fdo-pick li { flex-wrap:nowrap; min-width:0; } .fdo-slide .fdo-pick button { width:auto; padding:6px 10px; }
  .fdo-slide .fdo-pick b { font-size:12.5px; } .fdo-slide .fdo-pick span { font-size:11px; } .fdo-slide .fdo-pick s { display:none; }
}
`;
