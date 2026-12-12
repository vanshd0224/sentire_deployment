import { useState, type ReactNode } from "react";
import type { PageName } from "../types/appTypes";

/**
 * The phone's bottom bar for Christmas: a night-blue bar with a curved notch,
 * snow piled on its edge and a string of lights, and in the notch a snow
 * globe with the Discovery Set turning inside it (tap it and it shakes).
 * Same buttons as the everyday bar; only the dressing changes.
 */

const BULBS = ["#d62839", "#f4c542", "#2a9d5c", "#fff1d0", "#d62839"];

export default function ChristmasDock({
  currentPage,
  onNavigate,
  onOpenCart,
  onToggleSearch,
  cartCount,
  box,
}: {
  currentPage: PageName;
  onNavigate: (page: PageName) => void;
  onOpenCart: () => void;
  onToggleSearch: () => void;
  cartCount: number;
  box: ReactNode;
}) {
  const [shake, setShake] = useState(0);
  const isHome = currentPage === "home";
  const isPerfumes = currentPage === "perfumes" || currentPage === "bestsellers" || currentPage === "new-arrivals";
  const isDiscovery = currentPage === "discovery-set";

  return (
    <>
      <style>{`
        .xd { position:fixed; left:0; right:0; bottom:0; z-index:50; pointer-events:none; }
        @media (min-width: 901px) { .xd { display:none !important; } }
        .xd-bar { position:relative; pointer-events:auto; height: calc(64px + env(safe-area-inset-bottom, 0px));
          padding-bottom: env(safe-area-inset-bottom, 0px); display:flex; align-items:stretch;
          background: linear-gradient(180deg, #16306a 0%, #0c1b40 55%, #08132e 100%);
          -webkit-mask: radial-gradient(circle 38px at 50% -8px, transparent 37px, #000 38px);
                  mask: radial-gradient(circle 38px at 50% -8px, transparent 37px, #000 38px);
          box-shadow: 0 -6px 24px rgba(5,11,32,.35); }
        .xd-snow { position:absolute; top:-6px; height:11px; pointer-events:none; z-index:2; filter: drop-shadow(0 1px 1px rgba(10,25,60,.35)); }
        .xd-snow.l { left:0; right:calc(50% + 34px); }
        .xd-snow.r { right:0; left:calc(50% + 34px); transform: scaleX(-1); }
        .xd-bulbs { position:absolute; top:5px; height:8px; display:flex; justify-content:space-around; pointer-events:none; z-index:2; }
        .xd-bulbs.l { left:6px; right:calc(50% + 44px); }
        .xd-bulbs.r { right:6px; left:calc(50% + 44px); }
        .xd-bulbs i { width:5px; height:7px; border-radius:50% 50% 50% 50% / 60% 60% 40% 40%;
          animation: xdTwinkle 2.2s ease-in-out infinite; }
        @keyframes xdTwinkle { 0%,100% { opacity:1; } 50% { opacity:.35; } }

        .xd-item { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px;
          background:none; border:0; padding:8px 0 0; color:#e6dfcf; -webkit-tap-highlight-color:transparent; position:relative; }
        .xd-item:active { transform: scale(.94); }
        .xd-item .lbl { font-family: var(--font-sans); font-size:10px; letter-spacing:.02em; }
        .xd-item.on { color:#f3cf73; }
        .xd-item.on svg { filter: drop-shadow(0 0 6px rgba(243,207,115,.65)); }
        .xd-item.on::before { content:''; position:absolute; top:6px; width:4px; height:4px; border-radius:50%; background:#f3cf73; box-shadow:0 0 8px #f3cf73; }
        .xd-gap { flex: 0 0 84px; }
        .xd-badge { position:absolute; top:-5px; right:-8px; min-width:16px; height:16px; padding:0 4px; border-radius:999px;
          background: radial-gradient(circle at 35% 30%, #ff6b7d, #c8102e 60%, #8e0a1f); color:#fff; font-size:9px; font-weight:700;
          display:flex; align-items:center; justify-content:center; box-shadow: 0 2px 6px rgba(0,0,0,.35); }

        /* the snow globe in the notch */
        .xd-globe-btn { position:absolute; left:50%; top:-34px; transform:translateX(-50%); z-index:3; pointer-events:auto;
          display:flex; flex-direction:column; align-items:center; background:none; border:0; padding:0; -webkit-tap-highlight-color:transparent; }
        .xd-globe { position:relative; width:60px; height:60px; border-radius:50%; overflow:hidden; perspective:140px;
          display:flex; align-items:center; justify-content:center;
          background: radial-gradient(circle at 34% 28%, rgba(255,255,255,.75) 0 6%, rgba(220,235,255,.35) 18%, rgba(120,160,230,.25) 45%, rgba(18,38,90,.85) 100%);
          border: 1.5px solid rgba(255,255,255,.7);
          box-shadow: inset 0 -8px 14px rgba(5,11,32,.55), 0 6px 16px rgba(0,0,0,.35), 0 0 18px rgba(243,207,115,.35); }
        .xd-globe::after { content:''; position:absolute; left:8%; right:8%; bottom:0; height:22%; background: radial-gradient(ellipse at 50% 100%, #fff 0 40%, rgba(255,255,255,.6) 60%, transparent 75%); }
        .xd-globe-btn.is-on .xd-globe { box-shadow: inset 0 -8px 14px rgba(5,11,32,.55), 0 6px 16px rgba(0,0,0,.35), 0 0 0 2px #f3cf73, 0 0 22px rgba(243,207,115,.7); }
        .xd-globe-btn.shake .xd-globe { animation: xdShake .6s ease-in-out; }
        @keyframes xdShake { 0%,100% { transform: rotate(0); } 20% { transform: rotate(-14deg); } 40% { transform: rotate(12deg); } 60% { transform: rotate(-8deg); } 80% { transform: rotate(5deg); } }
        .xd-flake { position:absolute; top:-6px; width:3px; height:3px; border-radius:50%; background:#fff; opacity:.9; z-index:2;
          animation: xdFall 3.4s linear infinite; }
        .xd-globe-btn.shake .xd-flake { animation-duration: .9s; }
        @keyframes xdFall { 0% { transform: translate(0, 0); } 50% { transform: translate(6px, 34px); } 100% { transform: translate(-3px, 66px); } }
        .xd-base { width:44px; height:9px; margin-top:-3px; border-radius: 3px 3px 9px 9px;
          background: linear-gradient(180deg, #f6d98b, #b57f22); box-shadow: 0 2px 4px rgba(0,0,0,.35); }
        .xd-globe-btn .lbl { margin-top:3px; font-family: var(--font-sans); font-size:10px; color:#f3cf73; }

        .xd .snav-disc-tilt { display:block; transform-style:preserve-3d; transform: rotateX(-14deg); position:relative; z-index:1; }
        .xd .snav-disc-box { display:block; position:relative; width:0; height:0; transform-style:preserve-3d; animation: xdSpin 7s linear infinite; }
        .xd .snav-disc-face { position:absolute; backface-visibility:hidden; -webkit-backface-visibility:hidden; background-color:#121212; background-size:cover; background-position:center; }
        @keyframes xdSpin { from { transform: rotateY(-28deg); } to { transform: rotateY(332deg); } }

        @media (prefers-reduced-motion: reduce) {
          .xd-bulbs i, .xd-flake, .xd .snav-disc-box, .xd-globe-btn.shake .xd-globe { animation:none !important; }
        }
      `}</style>

      <div className="xd" aria-label="Mobile Bottom Navigation">
        <nav className="xd-bar">
          <button className={`xd-item${isHome ? " on" : ""}`} onClick={() => onNavigate("home")} aria-label="Home">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 10.5V20.5a1.5 1.5 0 0 0 1.5 1.5h13a1.5 1.5 0 0 0 1.5-1.5V10.5" />
              <path d="M10 22v-6h4v6" />
              <rect x="15.5" y="4" width="2.6" height="4.5" fill="currentColor" stroke="none" />
              <path d="M2.2 11.4 12 3.2l9.8 8.2" stroke="#fff" strokeWidth="3" />
            </svg>
            <span className="lbl">Home</span>
          </button>

          <button className={`xd-item${isPerfumes ? " on" : ""}`} onClick={() => onNavigate("perfumes")} aria-label="Shop perfumes">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <rect x="7" y="10" width="10" height="12" rx="2" />
              <path d="M10 10V8h4v2" />
              <path d="M8.6 8.2 C9.5 4 13 2.4 16.2 3.6 C17.4 4 18 5 18.2 6.2 L15.6 6.6 C14 5 11.6 5.6 11.6 8.2 Z" fill="#d62839" stroke="none" />
              <circle cx="18.3" cy="6.4" r="1.5" fill="#fff" stroke="none" />
              <rect x="8" y="7.4" width="8" height="2.2" rx="1.1" fill="#fff" stroke="none" />
            </svg>
            <span className="lbl">Perfumes</span>
          </button>

          <span className="xd-gap" aria-hidden />

          <button className="xd-item" onClick={onToggleSearch} aria-label="Search fragrances">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="M16.5 16.5l5 5" />
              <path d="M11 7.6v6.8M8.05 9.3l5.9 3.4M8.05 12.7l5.9-3.4" strokeWidth="1.1" />
            </svg>
            <span className="lbl">Search</span>
          </button>

          <button className="xd-item" onClick={onOpenCart} aria-label={`Cart${cartCount > 0 ? `, ${cartCount} items` : ""}`}>
            <span style={{ position: "relative", display: "flex" }}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="10" width="16" height="11" rx="1.5" />
                <rect x="3" y="7" width="18" height="3.5" rx="1" />
                <path d="M12 7v14" stroke="#d62839" strokeWidth="2" />
                <path d="M12 7c-1.5-3.5-5.5-3.5-5 -0.5C7.3 8 10 7.5 12 7Zm0 0c1.5-3.5 5.5-3.5 5-.5C16.7 8 14 7.5 12 7Z" stroke="#d62839" strokeWidth="1.5" />
              </svg>
              {cartCount > 0 && <span className="xd-badge">{cartCount > 9 ? "9+" : cartCount}</span>}
            </span>
            <span className="lbl">Cart</span>
          </button>
        </nav>
          <Snow side="l" />
        <Snow side="r" />
        <span className="xd-bulbs l" aria-hidden>
          {BULBS.map((c, i) => (
            <i key={i} style={{ background: c, boxShadow: `0 0 6px ${c}`, animationDelay: `${i * 0.4}s` }} />
          ))}
        </span>
        <span className="xd-bulbs r" aria-hidden>
          {BULBS.map((c, i) => (
            <i key={i} style={{ background: c, boxShadow: `0 0 6px ${c}`, animationDelay: `${0.2 + i * 0.4}s` }} />
          ))}
        </span>


        <button
          className={`xd-globe-btn${isDiscovery ? " is-on" : ""}${shake ? " shake" : ""}`}
          key={shake}
          onClick={() => {
            setShake((n) => n + 1);
            onNavigate("discovery-set");
          }}
          aria-label="Discovery set"
        >
          <span className="xd-globe">
            {[12, 30, 44, 22, 38, 52].map((x, i) => (
              <span key={i} className="xd-flake" style={{ left: `${x}%`, animationDelay: `${i * 0.55}s` }} />
            ))}
            {box}
          </span>
          <span className="xd-base" aria-hidden />
          <span className="lbl">Discovery</span>
        </button>
      </div>
    </>
  );
}

function Snow({ side }: { side: "l" | "r" }) {
  return (
    <svg className={`xd-snow ${side}`} viewBox="0 0 200 11" preserveAspectRatio="none" aria-hidden>
      <path
        d="M0 11 V5 Q8 1 16 4 T34 3.5 T52 5 T70 2.5 T90 4.5 T110 3 T130 5 T150 3 T168 4.5 T186 3.5 Q194 4 200 8 V11 Z"
        fill="#fff"
      />
    </svg>
  );
}
