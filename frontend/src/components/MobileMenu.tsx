import { useEffect } from "react";
import SentireLogo from "./SentireLogo";
import { christmasLine, isChristmasSeason } from "../config/season";

const XMAS = isChristmasSeason();

export type MenuLink = { label: string; href?: string; badge?: string };

type Props = {
  links: MenuLink[];
  active?: string;
  isLoggedIn?: boolean;
  userName?: string;
  onClose: () => void;
  onLink: (label: string) => void;
  onHome: () => void;
  onDiscovery: () => void;
  onAccount: () => void;
};

/**
 * The phone menu. A dark panel that slides in from the left: logo and close,
 * a gift card for the Discovery Set, the links set large and numbered, two
 * quick tiles, and the account button. In season it becomes a winter night
 * with fairy lights, falling snow and a snow drift along the bottom.
 */
export default function MobileMenu({
  links,
  active,
  isLoggedIn,
  userName,
  onClose,
  onLink,
  onHome,
  onDiscovery,
  onAccount,
}: Props) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  const askRudolph = () => {
    onClose();
    setTimeout(() => (document.getElementById("sentire-suite-trigger") as HTMLElement | null)?.click(), 250);
  };

  return (
    <div className="mm fixed inset-0 z-[99999] flex lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <style>{CSS}</style>
      <div className="mm-scrim" onClick={onClose} />
      <nav className={`mm-panel ${XMAS ? "is-xmas" : ""}`}>
        {XMAS && (
          <>
            <span className="mm-snow" aria-hidden>
              {Array.from({ length: 26 }, (_, i) => (
                <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${-(i * 0.73) % 9}s`, animationDuration: `${7 + (i % 5) * 1.6}s`, width: 2 + (i % 3), height: 2 + (i % 3) }} />
              ))}
            </span>
            <span className="mm-lights" aria-hidden>
              {Array.from({ length: 11 }, (_, i) => (
                <b key={i} style={{ left: `${4 + i * 9}%`, top: `${6 + Math.sin(i * 1.1) * 4 + 6}px`, animationDelay: `${i * 0.21}s`, background: ["#ff5a5a", "#ffd25a", "#5aff9c", "#5ab8ff", "#ff8ae0"][i % 5] }} />
              ))}
            </span>
          </>
        )}

        <div className="mm-head">
          <span
            className="mm-logo"
            onClick={() => {
              onClose();
              onHome();
            }}
          >
            <SentireLogo variant="navbar" theme="gold" className="cursor-pointer" />
          </span>
          <button className="mm-x" onClick={onClose} aria-label="Close menu">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        {/* The gift card */}
        <button
          className="mm-card"
          onClick={() => {
            onClose();
            onDiscovery();
          }}
          style={{ animationDelay: "60ms" }}
        >
          <span className="mm-card-txt">
            <span className="mm-eyebrow">{XMAS ? christmasLine() : "Start here"}</span>
            <span className="mm-card-title">{XMAS ? "The Secret Santa gift" : "The Discovery Set"}</span>
            <span className="mm-card-sub">6 × 6 ml extraits · ₹549</span>
          </span>
          <span className="mm-card-vials" aria-hidden>
            {["purple-oud", "mirai", "calantha"].map((id, i) => (
              <img key={id} src={`/xmas/bottles/${id}.webp`} alt="" style={{ transform: `rotate(${(i - 1) * 12}deg) translateY(${i === 1 ? -4 : 2}px)` }} />
            ))}
          </span>
        </button>

        <ol className="mm-links">
          {links.map((l, i) => {
            const on = active === l.label;
            return (
              <li key={l.label} style={{ animationDelay: `${120 + i * 45}ms` }}>
                <a
                  href={l.href || "/"}
                  className={on ? "on" : ""}
                  onClick={(e) => {
                    e.preventDefault();
                    onClose();
                    onLink(l.label);
                  }}
                >
                  <span className="mm-n">{String(i + 1).padStart(2, "0")}</span>
                  <span className="mm-l">{l.label}</span>
                  {l.badge && <span className="mm-badge">{l.badge}</span>}
                  <span className="mm-arrow" aria-hidden>
                    →
                  </span>
                </a>
              </li>
            );
          })}
        </ol>

        <div className="mm-tiles" style={{ animationDelay: `${140 + links.length * 45}ms` }}>
          <button onClick={askRudolph}>
            <span className="mm-ti">{XMAS ? "🦌" : "✦"}</span>
            <span>
              <b>{XMAS ? "Ask Rudolph" : "Ask the concierge"}</b>
              <small>Find the right gift</small>
            </span>
          </button>
          <button
            onClick={() => {
              onClose();
              onLink("Track Your Order");
            }}
          >
            <span className="mm-ti">📦</span>
            <span>
              <b>Track order</b>
              <small>Where's my parcel?</small>
            </span>
          </button>
        </div>

        <div className="mm-foot">
          <button
            className="mm-acc"
            onClick={() => {
              onClose();
              onAccount();
            }}
          >
            {isLoggedIn ? `My account${userName ? ` · ${userName}` : ""}` : "Sign in / My account"}
            <span aria-hidden>→</span>
          </button>
          <p>{XMAS ? "Merry Christmas from Jaipur ✦ Born in Heaven, Worn on Earth" : "Born in Heaven, Worn on Earth"}</p>
        </div>
        {XMAS && <span className="mm-drift" aria-hidden />}
      </nav>
    </div>
  );
}

const CSS = `
.mm-scrim { position:fixed; inset:0; background:rgba(5,8,18,.6); backdrop-filter: blur(6px); animation: mmFade .3s ease both; }
.mm-panel { position:relative; width:86%; max-width:380px; height:100%; overflow-y:auto; overflow-x:hidden;
  display:flex; flex-direction:column; gap:18px; padding: 22px 20px 26px;
  background: linear-gradient(180deg, #151517 0%, #0c0c0e 100%); color:#f3eee4;
  border-right: 1px solid rgba(217,180,90,.28); box-shadow: 20px 0 60px rgba(0,0,0,.5);
  animation: mmIn .45s cubic-bezier(.2,.9,.25,1) both; }
.mm-panel.is-xmas { background:
  radial-gradient(120% 60% at 80% 0%, rgba(80,120,220,.28), transparent 60%),
  linear-gradient(180deg, #0f1a3a 0%, #0a1129 55%, #070b1c 100%); padding-top: 30px; }
.mm-head { position:relative; z-index:2; display:flex; align-items:center; justify-content:space-between; }
.mm-x { width:38px; height:38px; border-radius:50%; display:grid; place-items:center; color:#f3eee4;
  background: rgba(255,255,255,.08); border:1px solid rgba(255,255,255,.14); cursor:pointer; transition: transform .25s, background .25s; }
.mm-x:active { transform: rotate(90deg) scale(.92); background: rgba(217,180,90,.25); }

.mm-card { flex:none; position:relative; z-index:2; display:flex; align-items:center; justify-content:space-between; gap:10px; text-align:left;
  padding: 16px 14px 16px 16px; border-radius: 16px; cursor:pointer; overflow:hidden; color:#fff;
  background: linear-gradient(135deg, #7d0f1f 0%, #4f0a15 100%); border:1px solid rgba(217,180,90,.45);
  box-shadow: 0 12px 30px rgba(125,15,31,.35), inset 0 1px 0 rgba(255,255,255,.15); animation: mmUp .5s cubic-bezier(.2,.9,.25,1) both; }
.mm-card-txt { display:flex; flex-direction:column; gap:3px; min-width:0; }
.mm-eyebrow { font-size:10px; letter-spacing:.14em; text-transform:uppercase; color:#f5d68a; font-weight:700; }
.mm-card-title { font-family: var(--font-display); font-size: 19px; line-height:1.1; letter-spacing:-.01em; font-weight:700; }
.mm-card-sub { font-size:12px; color: rgba(255,255,255,.75); }
.mm-card-vials { position:relative; display:flex; align-items:flex-end; height:64px; flex:none; }
.mm-card-vials img { height:62px; width:auto; margin-left:-8px; filter: drop-shadow(0 4px 6px rgba(0,0,0,.4)); }
.mm-ribbon { position:absolute; top:0; bottom:0; right:86px; width:10px; background: linear-gradient(90deg,#c9a24a,#f5d68a,#c9a24a); opacity:.55; }

.mm-links { position:relative; z-index:2; list-style:none; margin:0; padding:0; }
.mm-links li { border-bottom: 1px solid rgba(255,255,255,.08); animation: mmUp .5s cubic-bezier(.2,.9,.25,1) both; }
.mm-links a { display:flex; align-items:center; gap:12px; padding: 14px 4px; color:#f3eee4; text-decoration:none; }
.mm-n { font-family: var(--font-mono); font-size:11px; color: rgba(217,180,90,.75); width:20px; flex:none; }
.mm-logo img { filter: brightness(0) invert(1) sepia(.25); }
.mm-l { font-family: var(--font-display); font-size: 19px; white-space:nowrap; font-weight:600; letter-spacing:-.02em; line-height:1.1; }
.mm-badge { font-size:9px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; padding:3px 7px; border-radius:999px;
  color:#1a1206; background: linear-gradient(90deg,#c9a24a,#f5d68a); white-space:nowrap; }
.mm-arrow { margin-left:auto; color:#d9b45a; transition: transform .25s; }
.mm-links a:active .mm-arrow, .mm-links a:hover .mm-arrow { transform: translateX(4px); }
.mm-links a.on .mm-l { color:#f5d68a; }
.mm-links a.on .mm-n::before { content:'●'; position:absolute; margin-left:-12px; color:#f5d68a; font-size:8px; }

.mm-tiles { position:relative; z-index:2; display:grid; grid-template-columns:1fr 1fr; gap:10px; animation: mmUp .5s cubic-bezier(.2,.9,.25,1) both; }
.mm-tiles button { display:flex; align-items:center; gap:9px; text-align:left; padding: 12px 10px; border-radius:14px; cursor:pointer; color:#f3eee4;
  background: rgba(255,255,255,.06); border:1px solid rgba(255,255,255,.12); }
.mm-tiles b { display:block; font-size:13px; }
.mm-tiles small { display:block; font-size:10.5px; color: rgba(243,238,228,.6); }
.mm-ti { font-size:20px; }

.mm-foot { position:relative; z-index:2; margin-top:auto; display:flex; flex-direction:column; gap:12px; padding-bottom: 18px; }
.mm-acc { display:flex; align-items:center; justify-content:center; gap:10px; width:100%; padding: 15px; border-radius: 12px; cursor:pointer;
  font-size:12.5px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; color:#1a1206;
  background: linear-gradient(90deg, #c9a24a, #f5d68a 50%, #c9a24a); background-size: 200% 100%; animation: mmShine 4s linear infinite;
  box-shadow: 0 10px 24px rgba(217,180,90,.25); border:0; }
.mm-foot p { text-align:center; font-size:10px; letter-spacing:.12em; text-transform:uppercase; color: rgba(243,238,228,.45); margin:0; }

.mm-snow { position:absolute; inset:0; pointer-events:none; z-index:1; overflow:hidden; }
.mm-snow i { position:absolute; top:-10px; border-radius:50%; background:#fff; opacity:.75; animation: mmSnow linear infinite; }
.mm-lights { position:absolute; left:0; right:0; top:0; height:26px; z-index:3; pointer-events:none;
  background: radial-gradient(60% 18px at 50% -6px, transparent 70%, rgba(255,255,255,.25) 72%, transparent 76%); }
.mm-lights b { position:absolute; width:7px; height:10px; border-radius: 50% 50% 50% 50% / 40% 40% 60% 60%; animation: mmTwinkle 1.6s ease-in-out infinite;
  box-shadow: 0 0 10px currentColor; }
.mm-drift { position:sticky; bottom:-26px; display:block; margin: -40px -20px -26px; height:46px; z-index:1; pointer-events:none;
  background: radial-gradient(60% 100% at 20% 100%, #f4f7ff 60%, transparent 62%), radial-gradient(70% 100% at 75% 100%, #e8eefc 60%, transparent 62%); opacity:.95; }

@keyframes mmIn { from { transform: translateX(-100%); } to { transform:none; } }
@keyframes mmFade { from { opacity:0; } }
@keyframes mmUp { from { opacity:0; transform: translateY(14px); } }
@keyframes mmSnow { to { transform: translate3d(14px, 105vh, 0); } }
@keyframes mmTwinkle { 0%,100% { opacity:1; filter:brightness(1.2); } 50% { opacity:.35; filter:brightness(.7); } }
@keyframes mmShine { to { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) { .mm *, .mm-panel { animation: none !important; } }
`;
