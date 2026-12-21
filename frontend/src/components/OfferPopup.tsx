import { useEffect, useState } from "react";
import { DISCOVERY_PRICE, OFFERS_ON } from "../utils/offers";

const SEEN = "sentire_xmas_popup_seen";

/**
 * Christmas: once per visit, a short reminder of the offers. On a computer it
 * shows when the pointer heads for the tabs / close button; on a phone after
 * half a minute of browsing. Never on the bag or checkout pages.
 */
export default function OfferPopup({ page, onShop }: { page: string; onShop: () => void }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!OFFERS_ON) return;
    if (sessionStorage.getItem(SEEN)) return;
    if (page === "cart" || page === "checkout" || page === "order-success") return;
    const show = () => {
      if (sessionStorage.getItem(SEEN)) return;
      sessionStorage.setItem(SEEN, "1");
      setOpen(true);
    };
    const fine = matchMedia("(pointer: fine)").matches;
    const leave = (e: MouseEvent) => {
      if (e.clientY <= 4 && !e.relatedTarget) show();
    };
    let t = 0;
    if (fine) {
      // give people a moment on the page first
      t = window.setTimeout(() => document.addEventListener("mouseout", leave), 6000);
    } else {
      t = window.setTimeout(show, 30000);
    }
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("mouseout", leave);
    };
  }, [page]);

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);

  if (!open) return null;
  return (
    <div className="op" role="dialog" aria-modal="true" aria-label="Christmas offers">
      <style>{CSS}</style>
      <div className="op-scrim" onClick={() => setOpen(false)} />
      <div className="op-card">
        <button className="op-x" aria-label="Close" onClick={() => setOpen(false)}>
          ✕
        </button>
        <div className="op-top">
          <img src="/xmas/offers/disc-box.webp" alt="" />
          <span className="op-free">
            FREE
            <small>worth ₹{DISCOVERY_PRICE}</small>
          </span>
        </div>
        <div className="op-body">
          <span className="op-kick">🎅 Before you go</span>
          <h3>
            Buy two 50 ml of ₹2,200+,
            <br />
            <em>the Discovery Set is free.</em>
          </h3>
          <ul>
            <li>
              <b>Any 3 × 50 ml</b> for ₹2,999
            </li>
            <li>
              <b>2 × 50 ml under ₹2,200</b> for ₹2,199
            </li>
            <li>
              <b>Free 10 ml</b> with a 50 ml
            </li>
            <li>
              <b>Free perfume sample strips</b> with every order
            </li>
          </ul>
          <p className="op-note">Applied automatically in your bag · Sale ends 6 Jan</p>
          <button
            className="op-cta"
            onClick={() => {
              setOpen(false);
              onShop();
            }}
          >
            Show me the offers →
          </button>
          <button className="op-later" onClick={() => setOpen(false)}>
            Maybe later
          </button>
        </div>
      </div>
    </div>
  );
}

const CSS = `
.op { position:fixed; inset:0; z-index:100000; display:grid; place-items:center; padding:16px; }
.op-scrim { position:absolute; inset:0; background: rgba(8,6,12,.74); animation: opFade .3s ease both; }
.op-card { position:relative; width: min(420px, 100%); border-radius:20px; overflow:hidden; color:#fff;
  background: radial-gradient(120% 80% at 50% 0%, #b3182f, #7d0f1f 55%, #3d0610); border:1px solid rgba(245,214,138,.55);
  box-shadow: 0 30px 80px rgba(0,0,0,.55); animation: opPop .5s cubic-bezier(.2,1.2,.35,1) both; }
.op-x { position:absolute; right:12px; top:12px; z-index:2; width:34px; height:34px; border-radius:50%; border:0; cursor:pointer;
  background: rgba(0,0,0,.3); color:#fff; font-size:14px; }
.op-top { position:relative; height: 170px; display:grid; place-items:center;
  background: radial-gradient(closest-side, rgba(255,214,120,.45), transparent); }
.op-top img { height: 150px; width:auto; filter: drop-shadow(0 16px 26px rgba(0,0,0,.5)); animation: opFloat 3.5s ease-in-out infinite; }
.op-free { position:absolute; right: 22%; top: 18px; width:82px; height:82px; border-radius:50%; display:grid; place-content:center; text-align:center;
  font-family: var(--font-display); font-weight:900; font-size:22px; line-height:1; color:#7d0f1f; transform: rotate(14deg);
  background: radial-gradient(circle at 35% 30%, #fff6cf, #f1cf74 60%, #c99a3c); box-shadow: 0 8px 20px rgba(0,0,0,.4); }
.op-free small { font-family: var(--font-sans); font-size:8.5px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; margin-top:3px; }
.op-body { padding: 4px 24px 22px; text-align:center; }
.op-kick { font-size:11px; letter-spacing:.16em; text-transform:uppercase; font-weight:800; color:#f5d68a; }
.op-body h3 { margin: 8px 0 12px; font-family: var(--font-display); font-weight:800; font-size: 25px; line-height:1.1; letter-spacing:-.02em; }
.op-body h3 em { font-style:normal; color:#f5d68a; }
.op-body ul { list-style:none; margin:0 0 10px; padding:0; display:grid; gap:6px; font-size:13.5px; }
.op-body li { padding:7px 10px; border-radius:10px; background: rgba(255,255,255,.1); }
.op-body li b { color:#ffe9a8; }
.op-note { margin: 0 0 14px; font-size:11.5px; color: rgba(255,255,255,.7); }
.op-cta { width:100%; padding:14px; border-radius:999px; border:0; cursor:pointer; font-weight:800; font-size:13.5px; letter-spacing:.05em;
  text-transform:uppercase; color:#1a1206; background: linear-gradient(90deg,#c9a24a,#f5d68a 50%,#c9a24a); box-shadow: 0 10px 24px rgba(0,0,0,.35); }
.op-later { margin-top:10px; background:none; border:0; color: rgba(255,255,255,.65); font-size:12.5px; cursor:pointer; }
@keyframes opFade { from { opacity:0; } }
@keyframes opPop { from { opacity:0; transform: translateY(24px) scale(.94); } }
@keyframes opFloat { 50% { transform: translateY(-6px); } }
@media (prefers-reduced-motion: reduce) { .op * { animation:none !important; } }
`;
