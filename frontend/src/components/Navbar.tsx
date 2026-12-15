import { useState, useRef, useEffect } from "react";
import SentireLogo from "./SentireLogo";
import MobileMenu from "./MobileMenu";
import DesktopNav, { fromPrice } from "./DesktopNav";
import { ALL_PERFUMES } from "../data/perfumes";
import AnnouncementBar from "./AnnouncementBar";
import ChristmasNavDecor, { SantaHat } from "./ChristmasNavDecor";
import { isChristmasSeason } from "../config/season";

const XMAS = isChristmasSeason();

import type { PageName } from "../types/appTypes";

export interface PerfumeFilterOptions {
  size?: number;
  mood?: string;
  category?: string;
  collection?: string;
}

// the phone menu's links
const navLinks = [
  { label: "All Perfumes", href: "/perfumes" },
  { label: "Discovery Set", href: "/discovery-set", badge: "Hero • ₹549" },
  { label: "Best Sellers", href: "/bestsellers" },
  { label: "New Arrivals", href: "/new-arrivals" },
  { label: "Build Your Own Bundle", href: "/byob" },
  { label: "Track Your Order", href: "/track-order" },
];

interface NavbarProps {
  onOpenBundleModal?: () => void;
  onNavigate?: (page: PageName, filters?: PerfumeFilterOptions) => void;
  currentPage?: PageName;
  cartCount?: number;
  onOpenAccount?: () => void;
  onOpenCart?: () => void;
  onSelectProduct?: (product: any) => void;
  isSearchOpen?: boolean;
  onToggleSearch?: () => void;
  onCloseSearch?: () => void;
}

// what the search looks through: every perfume in the library
const SEARCHABLE_PRODUCTS = ALL_PERFUMES.map((p) => ({ ...p, price: fromPrice(p), notes: p.traces.join(", ") }));

export default function Navbar({
  onNavigate,
  currentPage,
  cartCount = 0,
  onOpenAccount,
  onOpenCart,
  onSelectProduct,
  isSearchOpen,
  onToggleSearch,
  onCloseSearch,
}: NavbarProps) {
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [internalSearchOpen, setInternalSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [cartPop, setCartPop] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userName, setUserName] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const updateAuth = () => {
      const logged = localStorage.getItem("sentire_is_logged_in") === "true";
      const rawName = localStorage.getItem("sentire_user_name") || "";
      setIsLoggedIn(logged);
      setUserName(rawName.startsWith("+") ? "" : rawName);
    };

    updateAuth();
    window.addEventListener("storage", updateAuth);
    const interval = setInterval(updateAuth, 1000);
    return () => {
      window.removeEventListener("storage", updateAuth);
      clearInterval(interval);
    };
  }, [mobileNavOpen]);

  const searchOpen =
    isSearchOpen !== undefined ? isSearchOpen : internalSearchOpen;
  const setSearchOpen = (val: boolean) => {
    if (val) {
      if (onToggleSearch) onToggleSearch();
      else setInternalSearchOpen(true);
    } else {
      if (onCloseSearch) onCloseSearch();
      else setInternalSearchOpen(false);
    }
  };

  // Keyboard shortcut: Cmd+K or Ctrl+K to trigger search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen(!searchOpen);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [searchOpen]);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchRef.current?.focus(), 100);
    }
  }, [searchOpen]);

  useEffect(() => {
    if (cartCount > 0) {
      setCartPop(true);
      const t = setTimeout(() => setCartPop(false), 400);
      return () => clearTimeout(t);
    }
  }, [cartCount]);

  const searchResults =
    searchQuery.trim() === ""
      ? []
      : SEARCHABLE_PRODUCTS.filter(
          (p) =>
            p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.desc.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.notes.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.scentFamily.toLowerCase().includes(searchQuery.toLowerCase()),
        );

  return (
    <>
      {" "}
      <style>{`
        @keyframes badgePop {
          0%   { transform: scale(1); }
          50%  { transform: scale(1.35); color: #6b1422; }
          100% { transform: scale(1); }
        }
        .nav-icon-btn {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 40px;
          height: 40px;
          border-radius: 50%;
          color: #161616;
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          cursor: pointer;
          background: transparent;
          border: none;
          outline: none;
        }
        .nav-icon-btn::before {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: 50%;
          background: rgba(107,20,34, 0.14);
          transform: scale(0);
          transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .nav-icon-btn:hover::before { transform: scale(1); }
        .nav-icon-btn:hover { color: #6b1422; }
        .nav-icon-btn svg { position: relative; z-index: 1; transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1); }
        .nav-icon-btn:hover svg { transform: scale(1.12); }
        .nav-icon-btn.active { background: #111111; color: #6b1422; box-shadow: 0 0 0 1px rgba(107,20,34,.45), 0 4px 16px rgba(0,0,0,.2); }
        .nav-phone { display: flex; }
        @media (min-width: 1024px) { .nav-phone { display: none; } }
      `}</style>{" "}
      <header className="sticky top-0 z-50 w-full border-b border-black/5 md:border-[color:var(--accent)]/15 bg-white transition-all">
        {" "}
        <AnnouncementBar />{" "}
        <div className="relative">
        <div
          className="nav-phone mx-auto items-center justify-between relative"
          style={{
            paddingLeft: "clamp(16px, 4.86vw, 42px)",
            paddingRight: "clamp(16px, 4.86vw, 42px)",
            height: "clamp(70px, 6.8vw, 96px)",
            minHeight: "clamp(70px, 6.8vw, 96px)",
          }}
        >
          {" "}
          {/* Left: Mobile Hamburger / Desktop Logo container */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0 mr-2 md:mr-6 lg:mr-8 relative z-30">
            <button
              aria-label="Toggle Mobile Navigation"
              onClick={() => setMobileNavOpen(true)}
              className="nav-icon-btn shrink-0 text-[#161616] relative z-30"
              style={{
                width: "clamp(42px, 5.1vw, 44px)",
                height: "clamp(42px, 4.4vw, 44px)",
                padding: 0,
              }}
            >
              <svg
                viewBox="0 0 28 20"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.2}
                strokeLinecap="round"
                className="w-[85%] h-auto"
              >
                {XMAS
                  ? [2, 10, 18].map((y) => (
                      <g key={y}>
                        <line x1="1" y1={y} x2="27" y2={y} stroke="#cfc8bb" strokeWidth={3.4} />
                        <line x1="1" y1={y} x2="27" y2={y} stroke="#fff" strokeWidth={2.4} />
                        <line x1="1" y1={y} x2="27" y2={y} stroke="#c8102e" strokeWidth={2.4} strokeDasharray="3 3" strokeLinecap="butt" />
                      </g>
                    ))
                  : (
                    <>
                      <line x1="1" y1="2" x2="27" y2="2" />
                      <line x1="1" y1="10" x2="27" y2="10" />
                      <line x1="1" y1="18" x2="27" y2="18" />
                    </>
                  )}
              </svg>
            </button>
          </div>
          {/* Mobile Centered Brand Logo */}
          <div className="flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-auto z-20 items-center justify-center max-w-[130px] xs:max-w-[160px] sm:max-w-[190px]">
            {XMAS && <SantaHat size={20} style={{ left: -8, top: -9, transform: "rotate(-16deg)" }} />}
            <SentireLogo
              variant="navbar"
              theme="gold"
              animated={false}
              onClick={() => onNavigate?.("home")}
              height="clamp(28px, 6.5vw, 48px)"
              className="shrink-0 max-w-full h-auto"
            />
          </div>{" "}
          {/* ── Action Icons Suite ── */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {" "}
            {/* Search Icon Button (Fixed size, opens overlay) */}
            <button
              aria-label="Search Fragrances"
              onClick={() => setSearchOpen(true)}
              className="nav-icon-btn shrink-0"
              style={{ width: 40, height: 40, borderRadius: "50%" }}
              title="Search (Ctrl+K)"
            >
              {" "}
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.6}
                strokeLinecap="round"
                className="h-[18px] w-[18px]"
              >
                {" "}
                <circle cx="11" cy="11" r="7" />{" "}
                <path d="m20 20-3.5-3.5" />{" "}
              </svg>{" "}
            </button>{" "}
            {/* Cart Button */}
            <button
              aria-label={`Shopping Bag (${cartCount} items)`}
              onClick={onOpenCart}
              className={`nav-icon-btn relative shrink-0 ${cartPop ? "animate-[badgePop_0.4s_ease-out]" : ""}`}
              style={{ width: 40, height: 40, borderRadius: "50%" }}
              title="Shopping Bag"
            >
              {" "}
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-[18px] w-[18px]"
              >
                {" "}
                {XMAS ? (
                  <>
                    <rect x="4" y="10" width="16" height="11" rx="1.5" />
                    <rect x="3" y="7" width="18" height="3.5" rx="1" />
                    <path d="M12 7v14" stroke="#c8102e" strokeWidth={2} />
                    <path d="M12 7c-1.5-3.5-5.5-3.5-5-.5C7.3 8 10 7.5 12 7Zm0 0c1.5-3.5 5.5-3.5 5-.5C16.7 8 14 7.5 12 7Z" stroke="#c8102e" strokeWidth={1.5} />
                  </>
                ) : (
                  <>
                    <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                    <path d="M3 6h18" /> <path d="M16 10a4 4 0 0 1-8 0" />
                  </>
                )}
              </svg>{" "}
              {cartCount > 0 && (
                <span className="on-dark absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#161616] text-[9px] max-sm:text-[12px] font-bold text-[#f2f2f0] shadow-md border border-[color:var(--accent)]/40">
                  {" "}
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </button>{" "}
          </div>{" "}
        </div>
        <DesktopNav
          currentPage={currentPage}
          cartCount={cartCount}
          open={megaOpen}
          onOpenChange={setMegaOpen}
          onNavigate={onNavigate}
          onSelectProduct={onSelectProduct}
          onSearch={() => setSearchOpen(true)}
          onOpenAccount={onOpenAccount}
          onOpenCart={onOpenCart}
        />
          {/* ── Seamless Full Header Search Bar Overlay (Never Overflows Frame) ── */}
          {searchOpen && (
            <div className="absolute inset-0 z-50 bg-[#fbfbfa] flex items-center justify-between px-4 sm:px-8 border-b border-[color:var(--accent)]/30 shadow-md animate-fadeIn">
              {" "}
              <div className="flex items-center gap-3 flex-1 mr-4">
                {" "}
                <span className="text-[color:var(--accent)] shrink-0">
                  {" "}
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.8}
                    className="h-5 w-5"
                  >
                    {" "}
                    <circle cx="11" cy="11" r="7" />{" "}
                    <path d="m20 20-3.5-3.5" strokeLinecap="round" />{" "}
                  </svg>{" "}
                </span>{" "}
                <input
                  ref={searchRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search fragrances, notes (e.g. oud, amber, vanilla, floral)..."
                  className="w-full bg-transparent text-sm sm:text-base text-ink placeholder:text-ink/40 outline-none font-sans font-medium"
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setSearchOpen(false);
                      setSearchQuery("");
                    }
                  }}
                 id="navbar-input-1" name="navbar-input-1"/>{" "}
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="text-xs uppercase tracking-wider text-ink/50 hover:text-ink font-semibold px-2 py-1 cursor-pointer"
                  >
                    {" "}
                    Clear
                  </button>
                )}
              </div>{" "}
              {/* Close Search Button */}
              <button
                onClick={() => {
                  setSearchOpen(false);
                  setSearchQuery("");
                }}
                className="nav-icon-btn shrink-0 text-ink/70 hover:text-ink"
                aria-label="Close search"
                title="Close (Esc)"
              >
                {" "}
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  className="h-5 w-5"
                >
                  {" "}
                  <path d="M18 6 6 18M6 6l12 12" />{" "}
                </svg>{" "}
              </button>{" "}
              {/* Live Search Results Dropdown Popover */}
              <div className="absolute left-4 right-4 sm:left-8 sm:right-8 top-full mt-2 z-50 rounded-[4px] border border-[color:var(--accent)]/40 bg-[#fbfbfa] p-4 shadow-2xl backdrop-blur-2xl animate-fadeIn max-h-[440px] overflow-y-auto luxury-scrollbar">
                {" "}
                <div className="flex items-center justify-between border-b border-black/8 pb-2 px-2 mb-2.5">
                  {" "}
                  <span className="text-[10px] max-sm:text-[12px] font-bold uppercase tracking-[0.06em] text-[color:var(--accent)]">
                    {" "}
                    {searchQuery.trim() === ""
                      ? "Curated Fragrance Suggestions"
                      : `Olfactory Discovery (${searchResults.length})`}
                  </span>{" "}
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="text-[10.5px] max-sm:text-[12px] text-ink/50 hover:text-ink cursor-pointer font-medium"
                    >
                      {" "}
                      Clear
                    </button>
                  )}
                </div>{" "}
                {searchQuery.trim() === "" ? (
                  <div>
                    {" "}
                    <p className="text-[11px] max-sm:text-[12px] text-ink/60 mb-2 px-1">
                      Popular searches & signature extraits:
                    </p>{" "}
                    <div className="flex flex-wrap gap-2 mb-4">
                      {" "}
                      {[
                        "White Oud",
                        "Deep Crush",
                        "Calantha",
                        "Rich",
                        "Purple Oud",
                        "Seductive",
                        "Mirai",
                      ].map((tag) => (
                        <button
                          key={tag}
                          onClick={() => setSearchQuery(tag)}
                          className="px-3 py-1 rounded-full text-xs font-medium bg-[#eeeeec] text-[#161616] hover:bg-[#6b1422] hover:text-white transition-colors cursor-pointer border border-[color:var(--accent)]/20"
                        >
                          {" "}
                          {tag}
                        </button>
                      ))}
                    </div>{" "}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {" "}
                      {SEARCHABLE_PRODUCTS.slice(0, 4).map((product) => (
                        <div
                          key={product.id}
                          onClick={() => {
                            onSelectProduct?.(product);
                            setSearchOpen(false);
                            setSearchQuery("");
                          }}
                          className="flex items-center gap-3 rounded-[4px] border border-black/6 bg-white p-2.5 hover:border-[color:var(--accent)] hover:shadow-md transition-all cursor-pointer group"
                        >
                          {" "}
                          <div className="h-11 w-11 shrink-0 rounded-lg bg-[#e9e9e6] p-1 flex items-center justify-center overflow-hidden border border-black/5">
                            {" "}
                            <img
                              src={product.img}
                              alt={product.name}
                              className="h-full w-full object-contain group-hover:scale-110 transition-transform duration-300"
                            />{" "}
                          </div>{" "}
                          <div className="flex-1 min-w-0">
                            {" "}
                            <h4 className="font-display text-xs font-bold text-ink truncate group-hover:text-[color:var(--accent)] transition-colors">
                              {" "}
                              {product.name}
                            </h4>{" "}
                            <p className="text-[10px] max-sm:text-[12px] text-ink/55 truncate">
                              {product.notes}
                            </p>{" "}
                          </div>{" "}
                          <div className="text-right shrink-0">
                            {" "}
                            <span className="text-xs font-bold text-ink block">
                              {" "}
                              {product.sizes.length > 1 ? "From " : ""}₹{product.price.toLocaleString()}
                            </span>{" "}
                          </div>{" "}
                        </div>
                      ))}
                    </div>{" "}
                  </div>
                ) : searchResults.length === 0 ? (
                  <div className="py-8 text-center text-xs text-ink/60 font-medium">
                    {" "}
                    <p>No fragrances found for "{searchQuery}"</p>{" "}
                    <p className="text-[10.5px] max-sm:text-[12px] text-[color:var(--accent)] mt-1">
                      Try "Oud", "Lavender", "Amber", or "Floral"
                    </p>{" "}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {" "}
                    {searchResults.map((product) => (
                      <div
                        key={product.id}
                        onClick={() => {
                          onSelectProduct?.(product);
                          setSearchOpen(false);
                          setSearchQuery("");
                        }}
                        className="flex items-center gap-3 rounded-[4px] border border-black/6 bg-white p-2.5 hover:border-[color:var(--accent)] hover:shadow-md transition-all cursor-pointer group"
                      >
                        {" "}
                        <div className="h-12 w-12 shrink-0 rounded-lg bg-[#e9e9e6] p-1 flex items-center justify-center overflow-hidden border border-black/5">
                          {" "}
                          <img
                            src={product.img}
                            alt={product.name}
                            className="h-full w-full object-contain group-hover:scale-110 transition-transform duration-300"
                          />{" "}
                        </div>{" "}
                        <div className="flex-1 min-w-0">
                          {" "}
                          <div className="flex items-center gap-1.5">
                            {" "}
                            <span className="text-[8px] max-sm:text-[12px] font-bold uppercase tracking-wider text-[color:var(--accent)] block">
                              {" "}
                              {product.num}
                            </span>{" "}
                            <span className="text-[8px] max-sm:text-[12px] font-semibold uppercase px-1.5 py-0.2 rounded bg-[#6b1422]/10 text-[color:var(--accent)] border border-[color:var(--accent)]/20">
                              {" "}
                              {product.scentFamily}
                            </span>{" "}
                          </div>{" "}
                          <h4 className="font-display text-xs font-bold text-ink truncate group-hover:text-[color:var(--accent)] transition-colors mt-0.5">
                            {" "}
                            {product.name}
                          </h4>{" "}
                          <p className="text-[10px] max-sm:text-[12px] text-ink/55 truncate mt-0.5">
                            {product.notes}
                          </p>{" "}
                        </div>{" "}
                        <div className="text-right shrink-0">
                          {" "}
                          <span className="text-xs font-bold text-ink block">
                            {" "}
                            {product.sizes.length > 1 ? "From " : ""}₹{product.price.toLocaleString()}
                          </span>{" "}
                          <span className="text-[9px] max-sm:text-[12px] text-[color:var(--accent)] font-medium group-hover:underline">
                            {" "}
                            View Scent →
                          </span>{" "}
                        </div>{" "}
                      </div>
                    ))}
                  </div>
                )}
              </div>{" "}
            </div>
          )}
        </div>{" "}
        {XMAS && (
          <ChristmasNavDecor
            hidden={megaOpen || searchOpen || mobileNavOpen}
            onShop={() => onNavigate?.("perfumes")}
          />
        )}
      </header>{" "}
      {/* ── Mobile menu ── */}
      {mobileNavOpen && (
        <MobileMenu
          links={navLinks.map((l) => ({ label: l.label, href: l.href, badge: "badge" in l ? (l.badge as string) : undefined }))}
          active={currentPage === "discovery-set" ? "Discovery Set" : currentPage === "perfumes" ? "All Perfumes" : undefined}
          isLoggedIn={isLoggedIn}
          userName={userName}
          onClose={() => setMobileNavOpen(false)}
          onHome={() => onNavigate?.("home")}
          onDiscovery={() => onNavigate?.("discovery-set")}
          onAccount={() => onOpenAccount?.()}
          onLink={(label) => {
            if (label === "All Perfumes" || label === "Perfumes") onNavigate?.("perfumes");
            else if (label === "Discovery Set") onNavigate?.("discovery-set");
            else if (label === "Best Sellers") onNavigate?.("bestsellers");
            else if (label === "New Arrivals") onNavigate?.("new-arrivals");
            else if (label === "Product Personalisation") onNavigate?.("personalisation");
            else if (label === "Build Your Own Bundle") onNavigate?.("byob");
            else if (label === "Track Your Order") onNavigate?.("track-order");
            else onNavigate?.("home");
          }}
        />
      )}
    </>
  );
}
