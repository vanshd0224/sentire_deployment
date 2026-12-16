import { useEffect, useRef, useState } from "react";
import { ALL_PERFUMES, type PerfumeProduct } from "../data/perfumes";
import { DISCOVERY_PRICE } from "../utils/offers";
import { isChristmasSeason } from "../config/season";
import type { PageName } from "../types/appTypes";
import type { PerfumeFilterOptions } from "./Navbar";
import { SantaHat } from "./ChristmasNavDecor";

/**
 * The laptop nav bar: the logo in the middle, links on both sides, and an
 * "All perfumes" panel with every bottle. In season it wears the same winter
 * night as the phone menu; the rest of the year the bar is white.
 */

const XMAS = isChristmasSeason();

/** The bottles in the panel: every perfume that comes in 50 ml. */
const BOTTLES = ALL_PERFUMES.filter((p) => p.sizes.includes(50));
export const fromPrice = (p: PerfumeProduct) => Math.min(...p.sizes.map((s) => p.prices[s]));
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

const SIZES = [
  { label: "10 ml", sub: "Pocket spray", filter: { size: 10 } },
  { label: "30 ml", sub: "Travel bottle", filter: { size: 30 } },
  { label: "50 ml", sub: "Full bottle", filter: { size: 50 } },
];
const MOODS = [
  { label: "Date night", filter: { mood: "date-night" } },
  { label: "Party", filter: { mood: "party" } },
  { label: "Every day", filter: { mood: "regular" } },
  { label: "Casual", filter: { mood: "casual" } },
  { label: "Sport", filter: { mood: "sports" } },
];

type Props = {
  currentPage?: PageName;
  cartCount: number;
  open: boolean; // the perfumes panel
  onOpenChange: (open: boolean) => void;
  onNavigate?: (page: PageName, filters?: PerfumeFilterOptions) => void;
  onSelectProduct?: (product: PerfumeProduct) => void;
  onSearch: () => void;
  onOpenAccount?: () => void;
  onOpenCart?: () => void;
};

export default function DesktopNav({ currentPage, cartCount, open, onOpenChange, onNavigate, onSelectProduct, onSearch, onOpenAccount, onOpenCart }: Props) {
  const timer = useRef<number | undefined>(undefined);
  const trigger = useRef<HTMLAnchorElement>(null);
  const [pop, setPop] = useState(false);

  const show = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => onOpenChange(true), 90); // not when the mouse only passes over
  };
  const hide = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => onOpenChange(false), 180);
  };
  const close = () => {
    window.clearTimeout(timer.current);
    onOpenChange(false);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      close();
      trigger.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (!cartCount) return;
    setPop(true);
    const t = setTimeout(() => setPop(false), 400);
    return () => clearTimeout(t);
  }, [cartCount]);

  const go = (page: PageName, filters?: PerfumeFilterOptions) => (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return; // open in a new tab
    e.preventDefault();
    close();
    onNavigate?.(page, filters);
  };
  const link = (label: string, page: PageName, href: string) => (
    <a href={href} className="dn-link" aria-current={currentPage === page ? "page" : undefined} onClick={go(page)}>
      {label}
    </a>
  );

  return (
    <div className={`dn ${XMAS ? "is-xmas" : ""}`}>
      <style>{CSS}</style>
      <div className="dn-bar">
        <nav className="dn-side" aria-label="Main">
          <a
            ref={trigger}
            href="/perfumes"
            className="dn-link"
            aria-current={currentPage === "perfumes" ? "page" : undefined}
            aria-haspopup="true"
            aria-expanded={open}
            onMouseEnter={show}
            onMouseLeave={hide}
            onClick={go("perfumes")}
            onKeyDown={(e) => {
              if (e.key !== "ArrowDown") return;
              e.preventDefault();
              onOpenChange(true);
            }}
          >
            All perfumes
            <svg viewBox="0 0 12 8" className={open ? "up" : ""} aria-hidden>
              <path d="m1.5 1.5 4.5 4.5 4.5-4.5" />
            </svg>
          </a>
          {link("Best sellers", "bestsellers", "/bestsellers")}
          {link("New arrivals", "new-arrivals", "/new-arrivals")}
        </nav>

        <a href="/" className="dn-logo" aria-label="Sentire by PC, home" onClick={go("home")}>
          {XMAS && <SantaHat size={25} style={{ left: -11, top: -15, transform: "rotate(-16deg)" }} />}
          <span />
        </a>

        <div className="dn-side dn-right">
          {link("Discovery set", "discovery-set", "/discovery-set")}
          {link("Build a bundle", "byob", "/byob")}
          <div className="dn-icons">
            <button type="button" aria-label="Search" title="Search (Ctrl+K)" onClick={onSearch}>
              <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>
            </button>
            <button type="button" aria-label="Track your order" title="Track your order" onClick={go("track-order")}>
              <svg viewBox="0 0 24 24"><path d="M2.5 6.5h11v10h-11zM13.5 10h4l3.5 3.5v3h-7.5z" /><circle cx="7" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></svg>
            </button>
            <button type="button" id="navbar-account-btn" aria-label="Account and orders" title="Account and orders" onClick={onOpenAccount}>
              <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.8" /><path d="M4.5 20.5c.6-4 3.5-6 7.5-6s6.9 2 7.5 6" /></svg>
            </button>
            <button type="button" className={`dn-bag ${pop ? "pop" : ""}`} aria-label={`Shopping bag, ${cartCount} items`} onClick={onOpenCart}>
              <svg viewBox="0 0 24 24"><path d="M5 8h14l1 12.5H4zM8.5 10.5V7a3.5 3.5 0 0 1 7 0v3.5" /></svg>
              Bag
              {cartCount > 0 && <b>{cartCount > 99 ? "99+" : cartCount}</b>}
            </button>
          </div>
        </div>
      </div>

      {open && (
        <div className="dn-panel" onMouseEnter={show} onMouseLeave={hide}>
          <div className="dn-inner">
            <div className="dn-filters">
              <p className="dn-h">By size</p>
              <ul className="dn-sizes">
                {SIZES.map((s) => (
                  <li key={s.label}>
                    <a href={`/perfumes?size=${s.filter.size}`} onClick={go("perfumes", s.filter)}>
                      <b>{s.label}</b>
                      <span>{s.sub}</span>
                    </a>
                  </li>
                ))}
              </ul>
              <p className="dn-h">By occasion</p>
              <ul className="dn-moods">
                {MOODS.map((m) => (
                  <li key={m.label}>
                    <a href={`/perfumes?mood=${m.filter.mood}`} onClick={go("perfumes", m.filter)}>{m.label}</a>
                  </li>
                ))}
              </ul>
            </div>

            <ul className="dn-bottles">
              {BOTTLES.map((p, i) => (
                <li key={p.id} style={{ animationDelay: `${i * 22}ms` }}>
                  <a
                    href={`/perfumes/${p.id}/50ml`}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                      e.preventDefault();
                      close();
                      onSelectProduct?.(p);
                    }}
                  >
                    <img src={`/xmas/bottles/${p.id}.webp`} alt="" height={104} loading="lazy" />
                    <b>{p.name}</b>
                    <span>{p.sizes.length > 1 ? "From " : ""}{inr(fromPrice(p))}</span>
                  </a>
                </li>
              ))}
              <li style={{ animationDelay: "240ms" }}>
                <a href="/perfumes" className="dn-all" onClick={go("perfumes")}>
                  <b>See all perfumes</b>
                  <svg viewBox="0 0 20 10" aria-hidden><path d="M1 5h17M14 1l4 4-4 4" /></svg>
                </a>
              </li>
            </ul>

            <a href="/discovery-set" className="dn-gift" onClick={go("discovery-set")}>
              <span className="dn-vials" aria-hidden>
                {["calantha", "mirai", "purple-oud", "deep-crush", "rich", "seductive"].map((id, i) => (
                  <img key={id} src={`/discovery/open/vial-${id}.webp?v=2`} alt="" width={200} height={1180} loading="lazy" style={{ transform: `rotate(${(i - 2.5) * 4.5}deg) translateY(${Math.abs(i - 2.5) * 3}px)` }} />
                ))}
              </span>
              <b>{XMAS ? "The Secret Santa gift" : "The Discovery Set"}</b>
              <span>Six 6 ml perfumes in a gift box</span>
              <em>{inr(DISCOVERY_PRICE)}</em>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

const CSS = `
.dn { display:none; --dn-ink:#161616; --dn-soft:rgba(22,22,22,.62); --dn-line:rgba(22,22,22,.12); --dn-accent:#6b1422; --dn-hover:rgba(22,22,22,.06);
  --dn-bg:#fff; --dn-panel:#fff; --dn-badge:#6b1422; --dn-badge-ink:#fff; --dn-logo:#6b1422; position:relative; background:var(--dn-bg); color:var(--dn-ink); }
.dn.is-xmas { --dn-ink:#f5efe2; --dn-soft:rgba(245,239,226,.66); --dn-line:rgba(255,255,255,.12); --dn-accent:#f5d68a; --dn-hover:rgba(255,255,255,.08);
  --dn-bg:linear-gradient(180deg,#131f45,#0a1129); --dn-panel:linear-gradient(180deg,#0a1129,#070b1c); --dn-badge:#f5d68a; --dn-badge-ink:#1a1206;
  --dn-logo:linear-gradient(100deg,#c9a24a 0%,#f7e2a6 38%,#d9b45a 62%,#f5d68a 100%); box-shadow: inset 0 -1px 0 rgba(217,180,90,.45); }
@media (min-width:1024px) { .dn { display:block; } }

.dn-bar { max-width:1440px; height:82px; margin:0 auto; padding:0 clamp(24px,3vw,44px); display:grid; grid-template-columns:minmax(0,1fr) auto minmax(0,1fr); align-items:center; gap:clamp(16px,2.2vw,40px); }
.dn-side { display:flex; align-items:center; gap:clamp(16px,2vw,32px); min-width:0; }
.dn-right { justify-content:flex-end; }
.dn .dn-link { position:relative; display:inline-flex; align-items:center; gap:7px; padding:10px 0; white-space:nowrap; color:var(--dn-ink); text-decoration:none;
  font-family:var(--font-sans); font-size:14.5px; font-weight:600; letter-spacing:0; text-transform:none; }
.dn .dn-link::after { content:''; position:absolute; left:0; right:0; bottom:5px; height:2px; border-radius:2px; background:var(--dn-accent); transform:scaleX(0); transform-origin:left; transition:transform .25s cubic-bezier(.2,.8,.2,1); }
.dn .dn-link:hover::after, .dn .dn-link[aria-expanded="true"]::after, .dn .dn-link[aria-current]::after { transform:scaleX(1); }
.dn .dn-link[aria-current] { color:var(--dn-accent); }
.dn-link svg { width:10px; height:7px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; transition:transform .2s; }
.dn-link svg.up { transform:rotate(180deg); }
.dn a:focus-visible, .dn button:focus-visible { outline:2px solid var(--dn-accent); outline-offset:3px; border-radius:6px; }

.dn-logo { position:relative; display:block; }
.dn-logo > span { display:block; width:clamp(176px,16.5vw,232px); aspect-ratio:795/115; background:var(--dn-logo);
  -webkit-mask:url(/xmas/logo-mask.png) center/contain no-repeat; mask:url(/xmas/logo-mask.png) center/contain no-repeat; }

.dn-icons { display:flex; align-items:center; gap:2px; margin-right:-6px; }
.dn-icons button { display:inline-flex; align-items:center; justify-content:center; width:38px; height:38px; border:0; border-radius:999px; background:none; color:var(--dn-ink); cursor:pointer; transition:background .2s, color .2s; }
.dn-icons button:hover { background:var(--dn-hover); color:var(--dn-accent); }
.dn-icons svg { width:20px; height:20px; fill:none; stroke:currentColor; stroke-width:1.6; stroke-linecap:round; stroke-linejoin:round; flex:none; }
.dn-icons .dn-bag { width:auto; gap:7px; margin-left:8px; padding:0 14px 0 11px; border:1px solid var(--dn-line); font-family:var(--font-sans); font-size:14px; font-weight:600; text-transform:none; letter-spacing:0; }
.dn-bag b { display:grid; place-items:center; min-width:19px; height:19px; margin-right:-4px; padding:0 5px; border-radius:999px; background:var(--dn-badge); color:var(--dn-badge-ink); font-size:11.5px; font-weight:800; }
.dn-bag.pop b { animation:dnPop .4s ease-out; }
@media (max-width:1240px) { .dn-bar { gap:14px; } .dn-side { gap:15px; } .dn .dn-link { font-size:13.5px; } .dn-logo > span { width:160px; }
  .dn-icons { gap:0; } .dn-icons button { width:33px; } .dn-icons .dn-bag { font-size:0; gap:0; margin-left:2px; padding:0 8px; } .dn-bag b { margin:0 -2px 0 5px; } }

.dn-panel { position:absolute; left:0; right:0; top:100%; z-index:5; background:var(--dn-panel); border-top:1px solid var(--dn-line); box-shadow:0 30px 60px rgba(0,0,0,.35); animation:dnDrop .26s cubic-bezier(.2,.8,.2,1) both; max-height:calc(100vh - 120px); overflow-y:auto; }
.dn-inner { max-width:1440px; margin:0 auto; padding:30px clamp(24px,3vw,44px) 34px; display:grid; grid-template-columns:200px minmax(0,1fr) 236px; gap:clamp(24px,3vw,48px); align-items:stretch; }
.dn-h { margin:0 0 10px; font-family:var(--font-sans); font-size:13px; font-weight:600; color:var(--dn-soft); }
.dn ul { list-style:none; margin:0; padding:0; }
.dn-sizes { margin-bottom:24px !important; border-top:1px solid var(--dn-line); }
.dn-sizes a { display:flex; align-items:baseline; justify-content:space-between; padding:9px 0; border-bottom:1px solid var(--dn-line); color:var(--dn-ink); text-decoration:none; transition:color .2s, padding .2s; }
.dn-sizes b { font-size:16px; font-weight:700; } .dn-sizes span { font-size:12.5px; color:var(--dn-soft); }
.dn-sizes a:hover { color:var(--dn-accent); padding-left:6px; }
.dn-moods { display:flex; flex-wrap:wrap; gap:7px; }
.dn-moods a { display:block; padding:6px 12px; border:1px solid var(--dn-line); border-radius:999px; color:var(--dn-ink); text-decoration:none; font-size:13px; font-weight:500; transition:border-color .2s, color .2s; }
.dn-moods a:hover { border-color:var(--dn-accent); color:var(--dn-accent); }

.dn-bottles { display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); gap:10px 8px; }
.dn-bottles li { animation:dnUp .4s cubic-bezier(.2,.8,.2,1) both; }
.dn-bottles a { display:flex; flex-direction:column; align-items:center; height:100%; padding:12px 4px 11px; border-radius:14px; text-align:center; text-decoration:none; color:var(--dn-ink); transition:background .2s; }
.dn-bottles a:hover { background:var(--dn-hover); }
.dn-bottles img { height:104px; width:auto; transition:transform .35s cubic-bezier(.2,.9,.3,1.2); filter:drop-shadow(0 8px 10px rgba(0,0,0,.3)); }
.dn-bottles a:hover img { transform:translateY(-5px) rotate(-3deg); }
.dn-bottles b { margin-top:10px; font-size:13.5px; font-weight:600; line-height:1.2; } .dn-bottles span { margin-top:2px; font-size:12px; color:var(--dn-soft); font-variant-numeric:tabular-nums; }
.dn-bottles .dn-all { justify-content:center; gap:10px; border:1px solid var(--dn-line); color:var(--dn-accent); } .dn-all b { margin:0; }
.dn-all svg { width:24px; fill:none; stroke:currentColor; stroke-width:1.6; stroke-linecap:round; stroke-linejoin:round; transition:transform .25s; } .dn-all:hover svg { transform:translateX(5px); }

.dn-gift { display:flex; flex-direction:column; justify-content:flex-end; padding:20px; border-radius:18px; border:1px solid rgba(217,180,90,.55); color:#fff; text-decoration:none; overflow:hidden;
  background:radial-gradient(90% 55% at 50% 22%, rgba(245,214,138,.32), transparent 70%), linear-gradient(160deg,#8a1326,#4a0913); }
.dn-vials { display:flex; align-items:flex-end; justify-content:center; flex:1; min-height:150px; padding-bottom:22px; }
.dn-vials img { height:150px; width:auto; margin:0 1px; transform-origin:bottom center; filter:drop-shadow(0 8px 10px rgba(0,0,0,.4)); transition:transform .4s; }
.dn-gift b { font-family:var(--font-display); font-size:21px; font-weight:700; line-height:1.1; letter-spacing:-.015em; } .dn-gift > span:not(.dn-vials) { margin-top:5px; font-size:13px; color:rgba(255,255,255,.8); }
.dn-gift em { margin-top:12px; align-self:flex-start; padding:6px 14px; border-radius:999px; background:#f5d68a; color:#1a1206; font-style:normal; font-size:14px; font-weight:800; }
@media (max-width:1240px) { .dn-inner { grid-template-columns:168px minmax(0,1fr) 196px; gap:20px; } .dn-bottles img { height:88px; } .dn-bottles b { font-size:12.5px; } .dn-sizes span { font-size:11.5px; } .dn-vials img { height:104px; } }

@keyframes dnDrop { from { opacity:0; transform:translateY(-8px); } }
@keyframes dnUp { from { opacity:0; transform:translateY(12px); } }
@keyframes dnPop { 50% { transform:scale(1.3); } }
@media (prefers-reduced-motion:reduce) { .dn *, .dn-panel { animation:none !important; transition:none !important; } }
`;
