import { useEffect, useState, type ReactNode } from "react";
import type { PageName } from "../types/appTypes";

/**
 * The phone's bottom bar for Christmas: a curved bar with a bauble. The tab
 * you are on rises into a red Christmas bauble and the bar dips under it;
 * tap another tab and the bauble and the dip slide across to it. Snow lies
 * along the bar's edge and a string of lights twinkles on it, both parting
 * around the dip. Same buttons as the everyday bar.
 */

type Tab = "home" | "perfumes" | "discovery" | "search" | "cart";
const TABS: Tab[] = ["home", "perfumes", "discovery", "search", "cart"];
const BULBS = ["#d62839", "#f4c542", "#2a9d5c", "#fff1d0"];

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
  const fromPage: Tab | null =
    currentPage === "home"
      ? "home"
      : currentPage === "perfumes" || currentPage === "bestsellers" || currentPage === "new-arrivals"
        ? "perfumes"
        : currentPage === "discovery-set"
          ? "discovery"
          : currentPage === "cart"
            ? "cart"
            : null;
  // search is an overlay, not a page: the bauble visits it for a moment
  const [flash, setFlash] = useState<Tab | null>(null);
  useEffect(() => {
    if (!flash) return;
    const id = window.setTimeout(() => setFlash(null), 1400);
    return () => clearTimeout(id);
  }, [flash]);
  const active: Tab | null = flash ?? fromPage;
  const idx = active ? TABS.indexOf(active) : -1;
  const nx = idx >= 0 ? `${(idx + 0.5) * 20}%` : "50%";

  const go = (t: Tab) => {
    if (t === "home") onNavigate("home");
    else if (t === "perfumes") onNavigate("perfumes");
    else if (t === "discovery") onNavigate("discovery-set");
    else if (t === "cart") onOpenCart();
    else {
      setFlash("search");
      onToggleSearch();
    }
  };

  const label: Record<Tab, string> = { home: "Home", perfumes: "Perfumes", discovery: "Discovery", search: "Search", cart: "Cart" };
  const icon = (t: Tab, inBall: boolean): ReactNode => {
    if (t === "discovery") return <span className="xd-box">{box}</span>;
    const props = { viewBox: "0 0 24 24", width: inBall ? 24 : 22, height: inBall ? 24 : 22, fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
    if (t === "home")
      return (
        <svg {...props}>
          <path d="M4 10.5V20.5a1.5 1.5 0 0 0 1.5 1.5h13a1.5 1.5 0 0 0 1.5-1.5V10.5" />
          <path d="M10 22v-6h4v6" />
          <rect x="15.5" y="4" width="2.6" height="4.5" fill="currentColor" stroke="none" />
          <path d="M2.2 11.4 12 3.2l9.8 8.2" stroke="#fff" strokeWidth="3" />
        </svg>
      );
    if (t === "perfumes")
      return (
        <svg {...props}>
          <rect x="7" y="10" width="10" height="12" rx="2" />
          <path d="M10 10V8h4v2" />
          <path d="M8.6 8.2 C9.5 4 13 2.4 16.2 3.6 C17.4 4 18 5 18.2 6.2 L15.6 6.6 C14 5 11.6 5.6 11.6 8.2 Z" fill={inBall ? "#fff" : "#d62839"} stroke="none" />
          <circle cx="18.3" cy="6.4" r="1.5" fill="#fff" stroke="none" />
          <rect x="8" y="7.4" width="8" height="2.2" rx="1.1" fill="#fff" stroke="none" />
        </svg>
      );
    if (t === "search")
      return (
        <svg {...props}>
          <circle cx="11" cy="11" r="7" />
          <path d="M16.5 16.5l5 5" />
          <path d="M11 7.6v6.8M8.05 9.3l5.9 3.4M8.05 12.7l5.9-3.4" strokeWidth="1.1" />
        </svg>
      );
    return (
      <span style={{ position: "relative", display: "flex" }}>
        <svg {...props}>
          <rect x="4" y="10" width="16" height="11" rx="1.5" />
          <rect x="3" y="7" width="18" height="3.5" rx="1" />
          <path d="M12 7v14" stroke={inBall ? "#fff" : "#d62839"} strokeWidth="2" />
          <path d="M12 7c-1.5-3.5-5.5-3.5-5-.5C7.3 8 10 7.5 12 7Zm0 0c1.5-3.5 5.5-3.5 5-.5C16.7 8 14 7.5 12 7Z" stroke={inBall ? "#fff" : "#d62839"} strokeWidth="1.5" />
        </svg>
        {cartCount > 0 && <span className="xd-badge">{cartCount > 9 ? "9+" : cartCount}</span>}
      </span>
    );
  };

  return (
    <>
      <style>{`
        @property --nx { syntax: '<length-percentage>'; inherits: true; initial-value: 50%; }
        .xd { position:fixed; left:0; right:0; bottom:0; z-index:50; pointer-events:none; --nx: 50%;
          transition: --nx .5s cubic-bezier(.3,1.35,.45,1); }
        @media (min-width: 901px) { .xd { display:none !important; } }

        /* the bar, the snow and the lights share one dip, wherever the bauble is */
        .xd-dip { -webkit-mask: radial-gradient(circle 36px at var(--nx) -10px, transparent 35px, #000 36px);
                          mask: radial-gradient(circle 36px at var(--nx) -10px, transparent 35px, #000 36px); }
        .xd-bar { position:relative; pointer-events:auto; height: calc(62px + env(safe-area-inset-bottom, 0px));
          padding-bottom: env(safe-area-inset-bottom, 0px); display:flex; align-items:stretch;
          background: linear-gradient(180deg, #16306a 0%, #0c1b40 55%, #08132e 100%);
          box-shadow: 0 -6px 24px rgba(5,11,32,.35); }
        .xd-snow { position:absolute; left:0; right:0; top:-6px; height:11px; pointer-events:none; z-index:2;
          filter: drop-shadow(0 1px 1px rgba(10,25,60,.35)); }
        .xd-snow svg { display:block; width:100%; height:100%; }
        .xd-bulbs { position:absolute; left:4px; right:4px; top:6px; height:8px; display:flex; justify-content:space-between; pointer-events:none; z-index:2; }
        .xd-bulbs i { width:5px; height:7px; border-radius:50% 50% 50% 50% / 60% 60% 40% 40%; animation: xdTwinkle 2.2s ease-in-out infinite; }
        @keyframes xdTwinkle { 0%,100% { opacity:1; } 50% { opacity:.35; } }

        .xd-item { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px;
          background:none; border:0; padding:10px 0 0; color:#e6dfcf; -webkit-tap-highlight-color:transparent; position:relative; }
        .xd-item .ico { display:flex; transition: transform .35s ease, opacity .25s ease; }
        .xd-item .lbl { font-family: var(--font-sans); font-size:10px; letter-spacing:.02em; transition: color .3s ease; }
        .xd-item.on .ico { opacity:0; transform: translateY(-16px) scale(.6); }
        .xd-item.on .lbl { color:#f3cf73; transform: translateY(6px); }
        .xd-item:active .ico { transform: scale(.9); }
        .xd-badge { position:absolute; top:-5px; right:-8px; min-width:16px; height:16px; padding:0 4px; border-radius:999px;
          background: radial-gradient(circle at 35% 30%, #ff6b7d, #c8102e 60%, #8e0a1f); color:#fff; font-size:9px; font-weight:700;
          display:flex; align-items:center; justify-content:center; box-shadow: 0 2px 6px rgba(0,0,0,.35); border:1px solid #f3cf73; }

        /* the bauble */
        .xd-ball { position:absolute; left: var(--nx); top:-37px; width:54px; height:54px; transform: translateX(-50%); z-index:3;
          pointer-events:none; transition: opacity .3s ease; }
        .xd-ball.is-off { opacity:0; }
        .xd-ball .cap { position:absolute; left:50%; top:-7px; width:14px; height:9px; transform:translateX(-50%); border-radius:2px 2px 3px 3px;
          background: linear-gradient(180deg, #f6d98b, #b57f22); box-shadow: 0 1px 2px rgba(0,0,0,.3); }
        .xd-ball .cap::before { content:''; position:absolute; left:50%; top:-6px; width:7px; height:7px; margin-left:-3.5px; border:1.5px solid #d9b45a; border-radius:50%; }
        .xd-ball .orb { position:absolute; inset:0; border-radius:50%; display:flex; align-items:center; justify-content:center; color:#fff;
          background: radial-gradient(circle at 34% 28%, #ffd0d6 0 6%, #ff5a6e 18%, #d4182f 45%, #93091f 80%, #6a0615 100%);
          box-shadow: inset -6px -8px 14px rgba(60,0,10,.45), 0 8px 18px rgba(0,0,0,.4), 0 0 18px rgba(214,24,47,.45);
          animation: xdBob 3s ease-in-out infinite; perspective: 140px; overflow:hidden; }
        .xd-ball .orb::after { content:''; position:absolute; left:18%; top:12%; width:26%; height:16%; border-radius:50%; background: rgba(255,255,255,.55); filter: blur(1px); transform: rotate(-30deg); }
        @keyframes xdBob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
        .xd-ball .pop { display:flex; animation: xdPop .45s cubic-bezier(.3,1.6,.5,1); }
        @keyframes xdPop { from { transform: scale(.3); opacity:0; } to { transform:none; opacity:1; } }

        .xd .xd-box { display:flex; align-items:center; justify-content:center; width:24px; height:30px; perspective:140px; }
        .xd .snav-disc-tilt { display:block; transform-style:preserve-3d; transform: rotateX(-14deg); }
        .xd .snav-disc-box { display:block; position:relative; width:0; height:0; transform-style:preserve-3d; animation: xdSpin 7s linear infinite; }
        .xd .snav-disc-face { position:absolute; backface-visibility:hidden; -webkit-backface-visibility:hidden; background-color:#121212; background-size:cover; background-position:center; }
        @keyframes xdSpin { from { transform: rotateY(-28deg); } to { transform: rotateY(332deg); } }

        @media (prefers-reduced-motion: reduce) {
          .xd { transition:none; }
          .xd-bulbs i, .xd-ball .orb, .xd-ball .pop, .xd .snav-disc-box { animation:none !important; }
        }
      `}</style>

      <div className="xd" style={{ ["--nx" as string]: nx }} aria-label="Mobile Bottom Navigation">
        <nav className={`xd-bar${active ? " xd-dip" : ""}`}>
          {TABS.map((t) => (
            <button
              key={t}
              className={`xd-item${active === t ? " on" : ""}`}
              onClick={() => go(t)}
              aria-label={t === "cart" && cartCount > 0 ? `Cart, ${cartCount} items` : label[t]}
              aria-current={active === t && t !== "search" ? "page" : undefined}
            >
              <span className="ico">{icon(t, false)}</span>
              <span className="lbl">{label[t]}</span>
            </button>
          ))}
        </nav>
        <div className={`xd-snow${active ? " xd-dip" : ""}`} aria-hidden>
          <svg viewBox="0 0 400 11" preserveAspectRatio="none">
            <path
              d="M0 11 V5 Q8 1 16 4 T34 3.5 T52 5 T70 2.5 T90 4.5 T110 3 T130 5 T150 3 T168 4.5 T186 3.5 T206 4.5 T224 3 T244 5 T262 3 T282 4.5 T300 3 T320 5 T340 3.5 T360 4.5 T380 3 Q394 4 400 6 V11 Z"
              fill="#fff"
            />
          </svg>
        </div>
        <span className={`xd-bulbs${active ? " xd-dip" : ""}`} aria-hidden>
          {Array.from({ length: 14 }, (_, i) => {
            const c = BULBS[i % BULBS.length];
            return <i key={i} style={{ background: c, boxShadow: `0 0 6px ${c}`, animationDelay: `${(i * 0.37) % 2.2}s` }} />;
          })}
        </span>
        <span className={`xd-ball${active ? "" : " is-off"}`} aria-hidden>
          <span className="cap" />
          <span className="orb">
            {active && (
              <span className="pop" key={active}>
                {icon(active, true)}
              </span>
            )}
          </span>
        </span>
      </div>
    </>
  );
}
