import { OFFERS_ON } from "../../utils/offers";

/**
 * Christmas: the Discovery Set poster. The six vials hang on a ribbon
 * Christmas tree over the black box; the words sit in the empty red sky at
 * the top of the photo, and the shop details sit beside it (below on phones).
 */
export default function DiscoveryTreeHero({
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
  return (
    <section className="dt on-dark" aria-label="The SENTIRE Discovery Set, Christmas">
      <style>{CSS}</style>
      <div className="dt-in">
        <div className="dt-copy">
          <span className="dt-kick">The Discovery Set · 6 × 6 ml</span>
          <h1>
            Six scents,
            <br />
            <span>one perfect gift.</span>
          </h1>
          <p className="dt-lede">
            Calantha, Deep Crush, Mirai, Purple Oud, Rich and Seductive in one black box. Wear each for a day, then
            choose the one you want in 50 ml.
          </p>
          <div className="dt-price">
            <b>
              <span className="dt-rs">₹</span>
              {price}
            </b>
            <span>
              for six 6 ml sprays
              <br />
              (36 ml of extrait de parfum)
            </span>
          </div>
          <div className="dt-ctas">
            <button type="button" className="dt-btn gold" onClick={onAdd}>
              {added ? "Added to bag ✓" : `Add to bag · ₹${price}`}
            </button>
            <button type="button" className="dt-btn ghost" onClick={onExplore}>
              See all six
            </button>
          </div>
          {OFFERS_ON && (
            <p className="dt-offer">
              🎁 <b>Free</b> with two 50 ml of ₹2,200 or more (0809, White Oud). Your bag adds it for you.
            </p>
          )}
          <ul className="dt-facts">
            <li>
              <b>6</b>
              <span>extraits de parfum</span>
            </li>
            <li>
              <b>35%+</b>
              <span>perfume oil</span>
            </li>
            <li>
              <b>Jaipur</b>
              <span>crafted in</span>
            </li>
          </ul>
        </div>

        <div className="dt-art">
          <picture>
            <source media="(max-width: 899px)" srcSet="/xmas/discovery/tree-720.webp 720w, /xmas/discovery/tree-1024.webp 1024w" sizes="100vw" />
            <img
              src="/xmas/discovery/tree-1024.webp"
              width={1024}
              height={1536}
              alt="The six SENTIRE Discovery Set vials, Calantha, Deep Crush, Mirai, Purple Oud, Rich and Seductive, laid out as a Christmas tree along a red satin ribbon, above the black Discovery Set box"
              fetchPriority="high"
              decoding="async"
            />
          </picture>
          <span className="dt-glow" aria-hidden="true" />
          <div className="dt-poster" aria-hidden="true">
            <span className="dt-pk">SENTIRE</span>
            <span className="dt-merry">Merry Christmas</span>
            <span className="dt-ps">Six scents, wrapped for the season</span>
          </div>
        </div>
      </div>
    </section>
  );
}

// Cormorant Garamond (in /public/fonts), under its own name so it can't clash
const SERIF = '"SentireSerif", Georgia, serif';

const CSS = `
@font-face{font-family:"SentireSerif";src:url(/fonts/CormorantGaramond-Regular.woff2) format("woff2");font-weight:400;font-display:swap}
@font-face{font-family:"SentireSerif";src:url(/fonts/CormorantGaramond-Medium.woff2) format("woff2");font-weight:500;font-display:swap}
.dt{--dt-h:clamp(600px,calc(100svh - 110px),880px);position:relative;overflow:hidden;color:#fbeee0;
  background:radial-gradient(120% 95% at 72% 28%,#8a1724 0%,#6c0b18 42%,#40020b 100%)}
.dt::before{content:"";position:absolute;inset:0;pointer-events:none;
  background:radial-gradient(60% 50% at 18% 30%,rgba(255,214,140,.07),transparent 70%)}
.dt-in{position:relative;max-width:1240px;margin:0 auto;display:grid;
  grid-template-columns:minmax(0,1fr) auto;grid-template-rows:100%;align-items:center;
  gap:clamp(28px,4.5vw,72px);padding:0 clamp(20px,4vw,56px);
  height:var(--dt-h)}

/* the poster */
.dt-art{position:relative;height:100%;width:min(calc(var(--dt-h) * 2 / 3),50vw);container-type:inline-size;
  -webkit-mask-image:linear-gradient(to right,transparent 0,#000 9%,#000 91%,transparent 100%),linear-gradient(to bottom,transparent 0,#000 6%,#000 94%,transparent 100%);
  -webkit-mask-composite:source-in;
  mask-image:linear-gradient(to right,transparent 0,#000 9%,#000 91%,transparent 100%),linear-gradient(to bottom,transparent 0,#000 6%,#000 94%,transparent 100%);
  mask-composite:intersect}
.dt-art picture,.dt-art img{display:block;width:100%;height:100%}
.dt-art img{object-fit:cover;object-position:center top;animation:dtIn 1.4s cubic-bezier(.2,.7,.2,1) both}
.dt-glow{position:absolute;left:50%;top:23.4%;width:16cqw;height:16cqw;translate:-50% -50%;border-radius:50%;
  background:radial-gradient(circle,rgba(255,226,150,.85) 0%,rgba(255,200,110,.25) 35%,transparent 70%);
  mix-blend-mode:screen;animation:dtTwinkle 3.2s ease-in-out infinite}
.dt-poster{position:absolute;inset:0 0 auto 0;padding-top:8.5cqw;display:flex;flex-direction:column;align-items:center;
  text-align:center;gap:2.2cqw}
.dt-pk{font:300 max(9px,2.5cqw)/1 var(--font-sans,system-ui);letter-spacing:.6em;padding-left:.6em;color:#f3dfae;
  animation:dtUp .9s .25s both}
.dt-merry{font-family:${SERIF};font-weight:500;font-size:8.4cqw;line-height:1;letter-spacing:.07em;padding-left:.07em;
  text-transform:uppercase;color:#ebc978;text-shadow:0 1px 0 rgba(60,0,10,.4),0 6px 18px rgba(40,0,6,.35);animation:dtUp 1s .4s both}
.dt-ps{font:400 max(9px,2.2cqw)/1.3 var(--font-sans,system-ui);letter-spacing:.2em;padding-left:.2em;text-transform:uppercase;
  color:rgba(251,238,224,.88);animation:dtUp 1s .55s both}
.dt-ps::before{content:"";display:block;width:10cqw;height:1px;margin:0 auto 2.2cqw;background:rgba(235,201,120,.7)}

/* the shop side */
.dt-copy{max-width:520px;justify-self:end;animation:dtUp .9s .15s both}
.dt-kick{display:flex;align-items:center;gap:12px;font:500 11px/1 var(--font-sans,system-ui);letter-spacing:.28em;text-transform:uppercase;color:#ebc978}
.dt-kick::before{content:"";width:32px;height:1px;background:currentColor}
.dt .dt-copy h1{margin:20px 0 0;font-family:${SERIF};font-weight:400;font-size:clamp(42px,4.7vw,66px);line-height:1;letter-spacing:-.005em;
  text-transform:none;color:#fff4e4}
.dt .dt-copy h1 span{color:#ebc978}
.dt-lede{margin:16px 0 0;font-size:clamp(14px,1.15vw,16px);line-height:1.6;color:rgba(251,238,224,.82)}
.dt-price{display:flex;align-items:center;gap:14px;margin-top:22px}
.dt-price b{font-family:${SERIF};font-weight:500;font-size:clamp(42px,3.8vw,54px);line-height:1;color:#ebc978}
.dt-rs{font-family:var(--font-sans,system-ui);font-weight:400;font-size:.66em;vertical-align:.12em;margin-right:4px}
.dt-price span{font-size:12px;line-height:1.45;color:rgba(251,238,224,.7);border-left:1px solid rgba(243,212,138,.35);padding-left:14px}
.dt-ctas{display:flex;flex-wrap:wrap;gap:12px;margin-top:22px}
.dt-btn{border-radius:999px;padding:15px 26px;font:600 12px/1 var(--font-sans,system-ui);letter-spacing:.16em;text-transform:uppercase;
  cursor:pointer;transition:background-color .2s ease,border-color .2s ease}
.dt-btn.gold{background:#e8c675;color:#2a0710;border:1px solid #e8c675}
.dt-btn.gold:hover{background:#f2d690;border-color:#f2d690}
.dt-btn.ghost{background:transparent;color:#fbeee0;border:1px solid rgba(251,238,224,.45)}
.dt-btn.ghost:hover{background:rgba(251,238,224,.08)}
.dt-btn:focus-visible{outline:2px solid #f7dc93;outline-offset:3px}
.dt-offer{margin:18px 0 0;padding:10px 14px;border-radius:12px;font-size:12.5px;line-height:1.5;
  background:rgba(243,212,138,.1);border:1px solid rgba(243,212,138,.35);color:#fbeee0}
.dt-offer b{color:#f7dc93}
.dt-facts{display:flex;gap:0;margin:24px 0 0;padding:0;list-style:none}
.dt-facts li{flex:1;padding:0 14px;border-left:1px solid rgba(243,212,138,.3)}
.dt-facts li:first-child{padding-left:0;border-left:0}
.dt-facts b{display:block;font-family:${SERIF};font-weight:500;font-size:28px;line-height:1;color:#ebc978}
.dt-facts span{display:block;margin-top:4px;font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;color:rgba(251,238,224,.6)}

@keyframes dtIn{from{opacity:0;transform:scale(1.04)}to{opacity:1;transform:none}}
@keyframes dtUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes dtTwinkle{0%,100%{opacity:.35}50%{opacity:.95}}

/* phones and small tablets: the poster first, the shop details under it */
@media (max-width:899px){
  .dt{background:linear-gradient(180deg,#7a1220 0%,#5e0814 60%,#43030c 100%)}
  .dt-in{display:flex;flex-direction:column-reverse;height:auto;padding:0;gap:0}
  .dt-art{width:100%;max-width:600px;height:auto;aspect-ratio:2/3;margin:0 auto;
    -webkit-mask-image:linear-gradient(to bottom,#000 88%,transparent 100%);mask-image:linear-gradient(to bottom,#000 88%,transparent 100%)}
  .dt-copy{justify-self:auto;max-width:560px;margin:-4px auto 0;padding:0 22px 36px;text-align:center}
  .dt .dt-copy h1{font-size:clamp(36px,10vw,46px)}
  .dt-kick{justify-content:center;white-space:nowrap;letter-spacing:.2em;font-size:10px;gap:10px}
  .dt-kick::before{width:20px}
  .dt-kick::after{content:"";width:20px;height:1px;background:currentColor}
  .dt-price,.dt-ctas{justify-content:center}
  .dt-price{text-align:left}
  .dt-ctas .dt-btn{flex:1 1 200px}
  .dt-facts{justify-content:center;text-align:center}
  .dt-facts li{padding:0 10px}
  .dt-facts li:first-child{padding-left:10px}
}
@media (prefers-reduced-motion:reduce){
  .dt *,.dt *::before{animation:none!important}
}
`;
