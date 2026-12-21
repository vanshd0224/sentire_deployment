import { useState, useEffect, useLayoutEffect, useMemo, useRef, lazy, Suspense, useTransition } from "react";
import { syncAddToCartToShopifyStorefront } from "./utils/shopifyCart";
import { ALL_PERFUMES } from "./data/perfumes";
import { declineGift, settleGifts, undeclineGift } from "./utils/autoGifts";
import Navbar, { PerfumeFilterOptions } from "./components/Navbar";
import NotFoundPage from "./components/NotFoundPage";
import HeroRing from "./editorial/home/HeroRing";
// the previous opening, kept so it can be restored in one line
// import Hero from "./components/Hero";
import HoverHero from "./editorial/home/HoverHero";
import ChristmasHero from "./editorial/home/ChristmasHero";
import OfferSlider from "./components/OfferSlider";
import FreeDiscoveryOffer from "./components/FreeDiscoveryOffer";
import OfferPopup from "./components/OfferPopup";
import ChristmasFx from "./components/ChristmasFx";
import { isChristmasSeason } from "./config/season";

const XMAS_HERO = isChristmasSeason();
import { ScrollProgress } from "./editorial/home/CursorLabel";
import RetailerBadges from "./components/RetailerBadges";
import OpenTheBox from "./editorial/home/OpenTheBox";
import { restOffscreen } from "./utils/restOffscreen";
import { whenQuiet } from "./utils/quiet";

/** The home page: its sections rest while they are off screen. */
const homeRef = (el: HTMLElement | null) => (el ? restOffscreen(el) : undefined);
import BestSellers from "./components/BestSellers";
import NewArrivals from "./components/NewArrivals";
import Newsletter from "./components/Newsletter";
import WatchAndBuy from "./components/WatchAndBuy";
import CelebrityReacts from "./components/CelebrityReacts";
import InstagramSection from "./components/InstagramSection";
import Footer from "./components/Footer";
import type { CartItem } from "./components/CartDrawer";
import { ENGRAVING_FEE } from "./utils/engraving";
import MobileBottomNav from "./components/MobileBottomNav";
import SEOHead from "./components/SEOHead";

import type { PageName } from "./types/appTypes";

/**
 * Everything that isn't the landing page loads as its own chunk. The home
 * page used to parse the code for the Discovery Set, BYOB, the account
 * area and every modal before it could paint — about 1.2 MB of JavaScript
 * on a phone. Each of these now arrives when it's actually opened.
 */
const BundleBuilderModal = lazy(
  () => import("./components/BundleBuilderModal"),
);
const PerfumesPage = lazy(() => import("./components/PerfumesPage"));
const BestSellersPage = lazy(() => import("./components/BestSellersPage"));
const NewArrivalsPage = lazy(() => import("./components/NewArrivalsPage"));
const AboutPage = lazy(() => import("./components/AboutPage"));
const ByobPage = lazy(() => import("./components/ByobPage"));
const DiscoverySetPage = lazy(() => import("./components/DiscoverySetPage"));
const PersonalisationPage = lazy(
  () => import("./components/PersonalisationPage"),
);
const CartPage = lazy(() => import("./components/CartPage"));
const CartDrawer = lazy(() => import("./components/CartDrawer"));
const AccountDrawerModal = lazy(
  () => import("./components/AccountDrawerModal"),
);
const AccountPage = lazy(() => import("./components/AccountPage"));
const ClientServicesPage = lazy(
  () => import("./components/ClientServicesPage"),
);
const TrackOrderPage = lazy(() => import("./components/TrackOrderPage"));
const OrderSuccessPage = lazy(() => import("./components/OrderSuccessPage"));
const PartnersPage = lazy(() => import("./components/PartnersPage"));
const PolicyPage = lazy(() => import("./components/PolicyPage"));
const AdminPage = lazy(() => import("./components/AdminPage"));
const ProductPage = lazy(() => import("./editorial/product/ProductPage"));
const ExitIntentPopup = lazy(() => import("./components/ExitIntentPopup"));

export type { PageName };

/**
 * Every path the site answers to. Anything else is a genuine wrong URL and
 * gets the not-found page, instead of quietly showing the home page under a
 * "200 OK" (which also let search engines index junk URLs as duplicates).
 */
const KNOWN_PATHS =
  /^\/(?:$|index\.html|account|cart|bag|checkout|discovery-?set|about|our-story|extrait-de-parfum|35-percent|byob|build-your-own-bundle|personalisation|personalised-perfume|new-arrivals|bestsellers|best-sellers|perfumes|collections|products?|client-services|contact|faqs|shipping|track-order|order-success|partners|admin|privacy-policy|terms-and-conditions|refund-policy|shipping-policy|r\/|ai-information|pages\/)/;

function isKnownPath(path: string) {
  return KNOWN_PATHS.test(path.replace(/\/+$/, "") || "/");
}

/** A bag line's id: the same bottle with another engraving is another line. */
const lineId = (productId: string, size: number, text = "", date = "") =>
  `${productId}-${size}${text || date ? `-engraved-${text}-${date}` : ""}`;

export default function App() {
  const [isPending, startTransition] = useTransition();
  const [isBundleModalOpen, setIsBundleModalOpen] = useState(false);
  const [activeFilters, setActiveFilters] = useState<
    PerfumeFilterOptions | undefined
  >(undefined);
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem("sentire_cart_items");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.error("Error loading saved cart:", e);
    }
    return [];
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isReelOpen, setIsReelOpen] = useState(false);
  const [selectedProductModal, setSelectedProductModal] = useState<any>(null);
  // where the list was scrolled to when a product page opened, to return there
  const listScroll = useRef(0);
  const restoreScroll = useRef<number | null>(null);
  // once the list is showing again (before paint), put it back where it was
  useLayoutEffect(() => {
    if (!selectedProductModal && restoreScroll.current !== null) {
      window.scrollTo({ top: restoreScroll.current, behavior: "instant" });
      restoreScroll.current = null;
    }
  }, [selectedProductModal]);
  // Arrived straight on a product (a shared link, an ad): the list behind it
  // isn't built — with all its images — until the shopper goes back to it.
  const [landedOnProduct, setLandedOnProduct] = useState(() =>
    /^\/(perfumes|products?)\/[^/]+/i.test(window.location.pathname),
  );
  const [cartToast, setCartToast] = useState<{
    id: number;
    message: string;
    img?: string;
  } | null>(null);

  // Fetch the other pages in the background so opening one is instant. One at
  // a time, in the pauses: all twelve at once froze the page in the middle of
  // the opening animation.
  useEffect(() => {
    const t = setTimeout(() => {
      whenQuiet(
        () => void import("./components/PerfumesPage"),
        () => void import("./components/BestSellersPage"),
        () => void import("./components/NewArrivalsPage"),
        () => void import("./components/AboutPage"),
        () => void import("./components/ByobPage"),
        () => void import("./components/DiscoverySetPage"),
        () => void import("./components/PersonalisationPage"),
        () => void import("./components/CartPage"),
        () => void import("./components/AccountPage"),
        () => void import("./components/ClientServicesPage"),
        () => void import("./components/TrackOrderPage"),
        () => void import("./editorial/product/ProductPage"),
      );
    }, 1500);
    return () => clearTimeout(t);
  }, []);

  // a coupon entered or taken off can change which gifts are free
  const [discountTick, setDiscountTick] = useState(0);
  useEffect(() => {
    const on = () => setDiscountTick((n) => n + 1);
    window.addEventListener("sentire:discount-choice", on);
    return () => window.removeEventListener("sentire:discount-choice", on);
  }, []);

  const justAdded = useRef({ name: "", img: "", at: 0 }); // the customer's own last add
  // Christmas gifts the bag has earned go in by themselves (and come out if
  // they stop being free)
  useEffect(() => {
    const r = settleGifts(cartItems, ALL_PERFUMES);
    if (!r) return;
    setCartItems(r.items);
    if (r.added.length) {
      // say what they added first, then the gift that came with it
      const gift = `free ${r.added.map((g) => g.name).join(" + ")}`;
      const own = Date.now() - justAdded.current.at < 1500 ? justAdded.current : null;
      setCartToast({
        id: Date.now(),
        message: own ? `${own.name} + ${gift} 🎁 added` : `🎁 F${gift.slice(1)} added to your bag`,
        img: own?.img || r.added[0].image,
      });
    }
  }, [cartItems, discountTick]);

  useEffect(() => {
    try {
      localStorage.setItem("sentire_cart_items", JSON.stringify(cartItems));
    } catch (e) {
      console.error("Error saving cart to localStorage:", e);
    }
  }, [cartItems]);

  // Something in the bag: get Shiprocket Checkout ready in the background
  // (its script also pre-loads the checkout window), so "Proceed to
  // checkout" opens it straight away instead of after ~8–10 s.
  const hasBagItems = cartItems.length > 0;
  useEffect(() => {
    if (!hasBagItems) return;
    const warm = () =>
      import("./utils/shiprocketCheckout").then((m) => m.warmShiprocketCheckout()).catch(() => {});
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(warm, { timeout: 4000 });
    else window.setTimeout(warm, 2000);
  }, [hasBagItems]);

  useEffect(() => {
    if (cartToast) {
      const timer = setTimeout(() => setCartToast(null), 3500);
      return () => clearTimeout(timer);
    }
  }, [cartToast]);

  const [currentPage, setCurrentPage] = useState<PageName>(() => {
    const hash = window.location.hash;
    const path = window.location.pathname.toLowerCase();

    // Catch any incoming Shopify checkout redirects (/cart/c/..., /checkouts/..., /cart/variant:qty...) and forward directly to Shopify domain!
    if (
      path.includes("/cart/c/") ||
      path.includes("/checkouts/") ||
      path.startsWith("/checkout") ||
      (path.startsWith("/cart/") && path.includes(":"))
    ) {
      window.location.replace(
        `https://hbj1d0-99.myshopify.com${window.location.pathname}${window.location.search}`,
      );
      return "cart";
    }

    if (path.startsWith("/order-success")) return "order-success";
    if (path.startsWith("/partners")) return "partners";
    for (const policy of ["privacy-policy", "terms-and-conditions", "refund-policy", "shipping-policy"] as const)
      if (path.startsWith(`/${policy}`)) return policy;
    if (path.startsWith("/admin")) return "admin";
    if (hash === "#account" || path.includes("account")) return "account";
    if (
      hash === "#cart" ||
      path.includes("cart") ||
      path.includes("bag") ||
      hash === "#bag"
    )
      return "cart";
    if (
      hash === "#discovery-set" ||
      path.includes("discovery-set") ||
      hash === "#discoveryset" ||
      path.includes("discoveryset")
    )
      return "discovery-set";
    if (
      hash === "#about" ||
      path.includes("about") ||
      path.includes("our-story") ||
      path.includes("extrait-de-parfum") ||
      path.includes("35-percent")
    )
      return "about";
    if (
      hash === "#byob" ||
      path.includes("byob") ||
      path.includes("build-your-own-bundle")
    )
      return "byob";
    if (
      hash === "#personalisation" ||
      path.includes("personalisation") ||
      path.includes("personalised-perfume")
    )
      return "personalisation";
    if (hash === "#discovery-set" || path.includes("discovery-set"))
      return "discovery-set";
    if (hash === "#new-arrivals" || path.includes("new-arrivals"))
      return "new-arrivals";
    if (
      hash === "#bestsellers" ||
      path.includes("bestsellers") ||
      path.includes("best-sellers")
    )
      return "bestsellers";
    if (
      hash === "#perfumes" ||
      path.includes("perfumes") ||
      path.includes("collections") ||
      path.includes("products") ||
      path.includes("product")
    )
      return "perfumes";
    if (
      hash === "#client-services" ||
      path.includes("client-services") ||
      path.includes("contact") ||
      path.includes("faqs") ||
      path.includes("shipping")
    )
      return "client-services";
    if (hash === "#track-order" || path.includes("track-order"))
      return "track-order";
    return isKnownPath(path) ? "home" : "not-found";
  });

  const handleOpenProductModal = (product: any, size?: number) => {
    if (!product) return;
    const targetSize =
      size ||
      product.initialSize ||
      (product.sizes?.includes(50) ? 50 : product.sizes?.[0] || 50);
    // opening from a list: remember where the list was
    if (!selectedProductModal) listScroll.current = window.scrollY;
    setSelectedProductModal({ ...product, initialSize: targetSize });
    if (product && product.id) {
      try {
        window.history.pushState(
          { pdp: true },
          "",
          `/perfumes/${product.id}/${targetSize}ml`,
        );
      } catch (e) {}
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  // Back from a product page: to the list it came from, where it was left
  const handleCloseProductModal = () => {
    if (window.history.state?.pdp) {
      window.history.back(); // popstate closes it and restores the scroll
      return;
    }
    // landed straight on the product: go to the collection
    setLandedOnProduct(false);
    setSelectedProductModal(null);
    try {
      window.history.replaceState(null, "", "/perfumes");
    } catch (e) {}
    startTransition(() => setCurrentPage("perfumes"));
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  useEffect(() => {
    // Handle deep-linked or permanent product URL: /perfumes/seductive/10ml, /seductive/30ml, /products/sentire-dapper-50ml...
    const path = window.location.pathname.toLowerCase();
    const params = new URLSearchParams(window.location.search);
    const idFromQuery = params.get("id");

    let targetProductId: string | null = idFromQuery;
    let targetSize: number | undefined = undefined;

    // Check query params
    const querySize = params.get("size");
    if (querySize) {
      const parsedSize = parseInt(querySize, 10);
      if ([10, 30, 50].includes(parsedSize)) targetSize = parsedSize;
    }

    const pathParts = path.split("/").filter(Boolean);

    // Extract size from path parts (e.g. 10ml, 30ml, 50ml)
    for (const part of pathParts) {
      const sizeMatch = part.match(/^(\d+)(?:-?ml)?$/);
      if (sizeMatch) {
        const parsedNum = parseInt(sizeMatch[1], 10);
        if ([10, 30, 50].includes(parsedNum)) {
          targetSize = parsedNum;
        }
      }
    }

    // Extract perfume ID from path parts
    if (!targetProductId) {
      for (const part of pathParts) {
        if (
          ["perfumes", "products", "product"].includes(part) ||
          /^\d+(?:-?ml)?$/.test(part)
        )
          continue;
        const cleanPart = part
          .replace(/^sentire-/, "")
          .replace(/-(10|30|50)ml$/, "")
          .split(".")[0];
        const found = ALL_PERFUMES.find(
          (p) =>
            p.id.toLowerCase() === part.toLowerCase() ||
            p.id.toLowerCase() === cleanPart.toLowerCase() ||
            cleanPart.toLowerCase().startsWith(p.id.toLowerCase() + "-"),
        );
        if (found) {
          targetProductId = found.id;
          break;
        }
      }
    }

    if (targetProductId) {
      const match = ALL_PERFUMES.find(
        (p) => p.id.toLowerCase() === targetProductId?.toLowerCase(),
      );
      if (match) {
        setSelectedProductModal({ ...match, initialSize: targetSize });
        if (targetSize) {
          try {
            window.history.replaceState(
              null,
              "",
              `/perfumes/${match.id}/${targetSize}ml`,
            );
          } catch (e) {}
        }
      }
    }

    if (!targetProductId || !ALL_PERFUMES.some((p) => p.id.toLowerCase() === targetProductId?.toLowerCase())) {
      setLandedOnProduct(false);
    }

    const handlePopState = () => {
      const popPath = window.location.pathname.toLowerCase();
      const hash = window.location.hash;

      // a product URL: show that product's page over whatever list is behind it
      if (popPath.startsWith("/perfumes/")) {
        const parts = popPath.replace("/perfumes/", "").split("/");
        const slug = parts[0].split(".")[0];
        const match = ALL_PERFUMES.find(
          (p) => p.id.toLowerCase() === slug.toLowerCase(),
        );
        if (match) {
          const size = parseInt(parts[1] || "", 10);
          setSelectedProductModal({
            ...match,
            initialSize: [10, 30, 50].includes(size) ? size : undefined,
          });
          window.scrollTo({ top: 0, behavior: "instant" });
          return;
        }
      }
      // anything else closes the product page and returns to the list's place
      setLandedOnProduct(false);
      setSelectedProductModal((open: any) => {
        if (open) restoreScroll.current = listScroll.current;
        return null;
      });

      let nextPg: PageName = "home";

      if (popPath.startsWith("/order-success")) nextPg = "order-success";
      else if (popPath.startsWith("/partners")) nextPg = "partners";
      else if (popPath.startsWith("/privacy-policy")) nextPg = "privacy-policy";
      else if (popPath.startsWith("/terms-and-conditions")) nextPg = "terms-and-conditions";
      else if (popPath.startsWith("/refund-policy")) nextPg = "refund-policy";
      else if (popPath.startsWith("/shipping-policy")) nextPg = "shipping-policy";
      else if (popPath.startsWith("/admin")) nextPg = "admin";
      else if (hash === "#account" || popPath.includes("account"))
        nextPg = "account";
      else if (
        hash === "#cart" ||
        popPath.includes("cart") ||
        popPath.includes("bag")
      )
        nextPg = "cart";
      else if (
        hash === "#discovery-set" ||
        popPath.includes("discovery-set") ||
        hash === "#discoveryset" ||
        popPath.includes("discoveryset")
      )
        nextPg = "discovery-set";
      else if (
        hash === "#about" ||
        popPath.includes("about") ||
        popPath.includes("extrait-de-parfum") ||
        popPath.includes("35-percent")
      )
        nextPg = "about";
      else if (
        hash === "#byob" ||
        popPath.includes("byob") ||
        popPath.includes("build-your-own-bundle")
      )
        nextPg = "byob";
      else if (
        hash === "#personalisation" ||
        popPath.includes("personalisation") ||
        popPath.includes("personalised-perfume")
      )
        nextPg = "personalisation";
      else if (hash === "#discovery-set" || popPath.includes("discovery-set"))
        nextPg = "discovery-set";
      else if (hash === "#new-arrivals" || popPath.includes("new-arrivals"))
        nextPg = "new-arrivals";
      else if (hash === "#bestsellers" || popPath.includes("bestsellers"))
        nextPg = "bestsellers";
      else if (
        hash === "#perfumes" ||
        popPath.includes("perfumes") ||
        popPath.includes("products")
      )
        nextPg = "perfumes";
      else if (
        hash === "#client-services" ||
        popPath.includes("client-services") ||
        popPath.includes("contact")
      )
        nextPg = "client-services";
      else if (hash === "#track-order" || popPath.includes("track-order"))
        nextPg = "track-order";
      else nextPg = isKnownPath(popPath) ? "home" : "not-found";

      startTransition(() => {
        setCurrentPage(nextPg);
      });
    };

    const handleOpenCartEvent = () => {
      handleNavigate("cart");
    };

    window.addEventListener("popstate", handlePopState);
    window.addEventListener("sentire_open_cart", handleOpenCartEvent);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("sentire_open_cart", handleOpenCartEvent);
    };
  }, []);

  // Firebase auth (~100 KB) used to load on every page just to answer this
  // one click. The stored flag answers it for signed-in visitors; everyone
  // else only pays for Firebase when they actually open the account panel.
  const handleAccountClick = async () => {
    if (localStorage.getItem("sentire_is_logged_in") === "true") {
      handleNavigate("account");
      return;
    }
    try {
      const { auth } = await import("./lib/firebase");
      if (auth.currentUser) {
        handleNavigate("account");
        return;
      }
    } catch {}
    setIsAccountOpen(true);
  };

  const handleNavigate = (page: PageName, filters?: PerfumeFilterOptions) => {
    setSelectedProductModal(null); // leaving a product page for another page
    setLandedOnProduct(false);
    setActiveFilters(filters);
    const targetPath = page === "home" ? "/" : `/${page}`;
    if (window.location.pathname !== targetPath && !window.location.hash) {
      try {
        window.history.pushState(null, "", targetPath);
      } catch (e) {
        console.error("Could not update history state", e);
      }
    }
    startTransition(() => {
      setCurrentPage(page);
    });
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const handleAddToCart = (item: any, sizeArg?: number, priceArg?: number) => {
    const qtyToAdd = item?.quantity ?? 1;
    const safePrice =
      typeof priceArg === "number"
        ? priceArg
        : typeof item?.price === "number"
          ? item.price
          : 1489;
    const safeSize =
      typeof sizeArg === "number"
        ? sizeArg
        : typeof item?.size === "number"
          ? item.size
          : 50;
    const safeProductId = item?.productId || item?.id || "perfume-1";
    const safeName = item?.name || item?.product || "Luxury Extrait de Parfum";

    const pData = ALL_PERFUMES.find(
      (p) => p.id === safeProductId || p.id === item?.id,
    );
    const safeImage =
      item?.image ||
      item?.img ||
      (item?.swatch && item.swatch.startsWith("/assets/perfumes")
        ? item.swatch
        : null) ||
      pData?.img ||
      pData?.sizeImages?.[safeSize as 10 | 30 | 50]?.[0] ||
      "/assets/purple-oud-arrival.png";

    const isPersonalised = Boolean(item?.isPersonalised || item?.engravingText);
    const engravingText = item?.engravingText || "";
    const engravingDate = item?.engravingDate || "";

    const newItem = {
      id: lineId(safeProductId, safeSize, engravingText, engravingDate),
      productId: safeProductId,
      name: safeName,
      size: safeSize,
      price: safePrice,
      image: safeImage,
      img: safeImage,
      quantity: qtyToAdd,
      isPersonalised,
      engravingText,
      engravingDate,
      // Build-Your-Own-Bundle bottle: its bundle (2/3/4) sets the discount at checkout
      ...(item?.bundleSize ? { bundleSize: Number(item.bundleSize) } : {}),
      // a Christmas gift from the bag's "Add free": it comes out again if it stops being free
      ...(item?.autoGift ? { autoGift: true } : {}),
    };
    undeclineGift(item);

    setCartItems((prev) => {
      // bottles with another name on them are lines of their own
      const existingIndex = prev.findIndex(
        (i) =>
          i.productId === safeProductId &&
          i.size === safeSize &&
          (i.engravingText || "") === engravingText &&
          (i.engravingDate || "") === engravingDate,
      );
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + qtyToAdd,
          price: safePrice,
          isPersonalised,
          engravingText: engravingText || updated[existingIndex].engravingText,
          engravingDate: engravingDate || updated[existingIndex].engravingDate,
        };
        return updated;
      }
      return [...prev, newItem];
    });

    // Trigger real-time Shopify Storefront GraphQL mutation (cartCreate / cartLinesAdd)
    syncAddToCartToShopifyStorefront(newItem, qtyToAdd);

    // the Christmas effects send a little gift into the bag
    window.dispatchEvent(new CustomEvent("sentire:added"));
    // Stay on current page, update cart count badge, and show toast notification!
    const label = safeSize === 36 || /\bml\b/i.test(safeName) ? safeName : `${safeName} ${safeSize} ml`;
    justAdded.current = { name: label, img: safeImage, at: Date.now() };
    setCartToast({
      id: Date.now(),
      message: `${label} added to your bag`,
      img: safeImage,
    });
  };

  // the bag line meant: by its own id, else the plain bottle of that size
  const findLine = (lines: CartItem[], productId: string, size: number, id?: string) => {
    if (id) return lines.find((i) => i.id === id);
    const same = lines.filter((i) => i.productId === productId && i.size === size);
    return same.find((i) => !i.isPersonalised) || same[0];
  };

  const handleUpdateCartQuantity = (
    productId: string,
    size: number,
    delta: number,
    id?: string,
  ) => {
    const line = findLine(cartItems, productId, size, id);
    if (line && line.quantity + delta <= 0) declineGift(line);
    setCartItems((prev) => {
      const target = findLine(prev, productId, size, id);
      return prev
        .map((item) => (item === target ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0);
    });
  };

  const handleRemoveCartItem = (productId: string, size: number, id?: string) => {
    declineGift(findLine(cartItems, productId, size, id));
    setCartItems((prev) => {
      const target = findLine(prev, productId, size, id);
      return prev.filter((item) => item !== target);
    });
  };

  // Engrave one bottle of a plain line (it becomes a line of its own), change
  // the engraving on an engraved line, or take it off (no name and no date).
  const handleEngraveLine = (id: string, text: string, date: string) => {
    setCartItems((prev) => {
      const at = prev.findIndex((i) => i.id === id);
      if (at < 0) return prev;
      const line = prev[at];
      const on = Boolean(text || date);
      const plainPrice = line.price - (line.isPersonalised ? ENGRAVING_FEE : 0);
      const next: CartItem = {
        ...line,
        id: lineId(line.productId, line.size, text, date),
        price: plainPrice + (on ? ENGRAVING_FEE : 0),
        quantity: line.isPersonalised ? line.quantity : 1,
        isPersonalised: on,
        engravingText: text,
        engravingDate: date,
      };
      const rest = { ...line, quantity: line.quantity - next.quantity };
      const others = prev.filter((i) => i !== line);
      const twin = others.find((i) => i.id === next.id);
      const left = rest.quantity > 0 ? [rest] : [];
      if (twin)
        return prev.flatMap((i) => (i === line ? left : i === twin ? [{ ...i, quantity: i.quantity + next.quantity }] : [i]));
      return prev.flatMap((i) => (i === line ? [next, ...left] : [i]));
    });
  };

  const openBundleModal = () => setIsBundleModalOpen(true);
  const closeBundleModal = () => setIsBundleModalOpen(false);

  const totalCartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems],
  );

  return (
    <div className="min-h-screen w-full bg-cream text-ink mobile-page-padding lg:pb-0">
      <Suspense
        fallback={
          <div className="min-h-screen w-full bg-[#f2f2f0] flex items-center justify-center min-h-[500px]">
            <div className="h-6 w-6 rounded-full border-2 border-[#6b1422] border-t-transparent animate-spin"></div>
          </div>
        }
      >
        <SEOHead
          currentPage={currentPage}
          selectedProductModal={selectedProductModal}
        />
        {currentPage !== "cart" && !isReelOpen && (
          <Navbar
            onOpenBundleModal={openBundleModal}
            onNavigate={handleNavigate}
            currentPage={currentPage}
            cartCount={totalCartCount}
            onOpenCart={() => handleNavigate("cart")}
            onOpenAccount={handleAccountClick}
            onSelectProduct={handleOpenProductModal}
            isSearchOpen={isSearchOpen}
            onToggleSearch={() => setIsSearchOpen((prev) => !prev)}
            onCloseSearch={() => setIsSearchOpen(false)}
          />
        )}

        {/* While a page's code loads, only the page area waits — the header
            and footer stay — instead of the whole site going blank. */}
        <Suspense
          fallback={
            <div className="flex min-h-[70svh] w-full items-center justify-center bg-cream">
              <div className="h-6 w-6 rounded-full border-2 border-[#6b1422] border-t-transparent animate-spin" />
            </div>
          }
        >
        {/* A product opens as its own page. The page behind it stays
            mounted but hidden, so Back returns to it exactly as it was. */}
        {selectedProductModal && (
          <ProductPage
            product={{
              ...(ALL_PERFUMES.find((ap) => ap.id === selectedProductModal.id) ||
                selectedProductModal),
              initialSize: selectedProductModal.initialSize,
            }}
            onClose={handleCloseProductModal}
            cartItems={cartItems}
            onAddToCart={(prod, size, price) => {
              handleAddToCart(
                {
                  productId: prod.id,
                  name: prod.name,
                  price: price,
                  originalPrice: Math.round(price * 1.25), // at most 20% off
                  image: prod.img,
                  size: size,
                  isPersonalised: prod.isPersonalised,
                  engravingText: prod.engravingText,
                  engravingDate: prod.engravingDate,
                },
                size,
                price,
              );
            }}
            onUpdateCartQuantity={handleUpdateCartQuantity}
            onOpenCart={() => handleNavigate("cart")}
            onSelectProduct={handleOpenProductModal}
            onDiscovery={() => handleNavigate("discovery-set")}
            allProducts={ALL_PERFUMES}
          />
        )}
        {!landedOnProduct && (
        <div style={selectedProductModal ? { display: "none" } : undefined}>
        {currentPage === "perfumes" ? (
          <PerfumesPage
            onSelectProduct={handleOpenProductModal}
            onBackToHome={() => handleNavigate("home")}
            onOpenBundleModal={openBundleModal}
            initialFilters={activeFilters}
            cartItems={cartItems}
            onAddToCart={handleAddToCart}
            onUpdateCartQuantity={handleUpdateCartQuantity}
            onOpenCart={() => handleNavigate("cart")}
            productModalOpen={!!selectedProductModal}
          />
        ) : currentPage === "bestsellers" ? (
          <BestSellersPage
            onSelectProduct={handleOpenProductModal}
            onBackToHome={() => handleNavigate("home")}
            cartItems={cartItems}
            onAddToCart={handleAddToCart}
            onUpdateCartQuantity={handleUpdateCartQuantity}
            onOpenCart={() => handleNavigate("cart")}
          />
        ) : currentPage === "discovery-set" ? (
          <DiscoverySetPage
            onAddToCart={handleAddToCart}
            onOpenCart={() => handleNavigate("cart")}
            onBackToHome={() => handleNavigate("home")}
            onNavigate={handleNavigate}
          />
        ) : currentPage === "new-arrivals" ? (
          <NewArrivalsPage
            onSelectProduct={handleOpenProductModal}
            onBackToHome={() => handleNavigate("home")}
            cartItems={cartItems}
            onAddToCart={handleAddToCart}
            onUpdateCartQuantity={handleUpdateCartQuantity}
            onOpenCart={() => handleNavigate("cart")}
          />
        ) : currentPage === "about" ? (
          <AboutPage
            onBackToHome={() => handleNavigate("home")}
            onNavigateToPerfumes={() => handleNavigate("perfumes")}
            onNavigate={(page) => handleNavigate(page as PageName)}
          />
        ) : currentPage === "byob" ? (
          <ByobPage
            onBackToHome={() => handleNavigate("home")}
            onAddToCart={handleAddToCart}
            onOpenCart={() => handleNavigate("cart")}
            onOpenAccount={handleAccountClick}
          />
        ) : currentPage === "personalisation" ? (
          <PersonalisationPage
            onBackToHome={() => handleNavigate("home")}
            onAddToCart={handleAddToCart}
            onOpenCart={() => handleNavigate("cart")}
          />
        ) : currentPage === "client-services" ? (
          <ClientServicesPage
            onBackToHome={() => handleNavigate("home")}
            onNavigate={(page) => handleNavigate(page as PageName)}
          />
        ) : currentPage === "account" ? (
          <AccountPage
            onNavigate={handleNavigate}
            onOpenLoginModal={() => setIsAccountOpen(true)}
          />
        ) : currentPage === "track-order" ? (
          <TrackOrderPage
            onBackToHome={() => handleNavigate("home")}
            onNavigateToContact={() => handleNavigate("client-services")}
          />
        ) : currentPage === "privacy-policy" ||
          currentPage === "terms-and-conditions" ||
          currentPage === "refund-policy" ||
          currentPage === "shipping-policy" ? (
          <PolicyPage slug={currentPage} onNavigate={handleNavigate} />
        ) : currentPage === "partners" ? (
          <PartnersPage />
        ) : currentPage === "admin" ? (
          <AdminPage />
        ) : currentPage === "order-success" ? (
          <OrderSuccessPage
            onNavigate={handleNavigate}
            onClearCart={() => setCartItems([])}
          />
        ) : currentPage === "not-found" ? (
          <NotFoundPage onNavigate={handleNavigate} />
        ) : currentPage === "cart" ? (
          <CartPage
            items={cartItems}
            onUpdateQuantity={handleUpdateCartQuantity}
            onRemoveItem={handleRemoveCartItem}
            onEngrave={handleEngraveLine}
            onClearCart={() => setCartItems([])}
            onAddToCart={handleAddToCart}
            onNavigate={(page) => handleNavigate(page as PageName)}
            onOpenLoginModal={() => setIsAccountOpen(true)}
          />
        ) : (
          <main ref={homeRef}>
            <ScrollProgress />
            {XMAS_HERO ? (
              <ChristmasHero
                onNavigate={handleNavigate}
                onSelectProduct={handleOpenProductModal}
              />
            ) : (
              <HoverHero
                onNavigate={handleNavigate}
                onSelectProduct={handleOpenProductModal}
              />
            )}
            <OfferSlider
              onShop={() => handleNavigate("perfumes", { size: 50 })}
              lead={
                <FreeDiscoveryOffer
                  asSlide
                  onAddToCart={handleAddToCart}
                  onOpenCart={() => handleNavigate("cart")}
                  onDiscovery={() => handleNavigate("discovery-set")}
                />
              }
            />
            <WatchAndBuy
              onAddToCart={handleAddToCart}
              onOpenCart={() => handleNavigate("cart")}
              onSelectProduct={handleOpenProductModal}
              onReelStateChange={setIsReelOpen}
            />
            <RetailerBadges />
            <div className="cv-section">
            <BestSellers
              cartItems={cartItems}
              onAddToCart={handleAddToCart}
              onUpdateCartQuantity={handleUpdateCartQuantity}
              onNavigate={handleNavigate}
              onSelectProduct={handleOpenProductModal}
            />
            </div>
            <OpenTheBox
              onAddToCart={handleAddToCart}
              onOpenCart={() => handleNavigate("cart")}
              onExplore={() => handleNavigate("discovery-set")}
            />
            <div className="cv-section">
            <NewArrivals
              cartItems={cartItems}
              onAddToCart={handleAddToCart}
              onUpdateCartQuantity={handleUpdateCartQuantity}
              onNavigate={handleNavigate}
              onSelectProduct={handleOpenProductModal}
            />
            </div>
            <HeroRing
              onNavigate={handleNavigate}
              onSelectProduct={handleOpenProductModal}
            />
            <CelebrityReacts />
            <Newsletter />
            <InstagramSection />
          </main>
        )}
        </div>
        )}
        </Suspense>

        <Footer onNavigate={handleNavigate} />
        {XMAS_HERO && <ChristmasFx />}
        <OfferPopup page={currentPage} onShop={() => handleNavigate("perfumes", { size: 50 })} />

        {!isCartOpen &&
          !isBundleModalOpen &&
          !isReelOpen &&
          !selectedProductModal &&
          currentPage !== "personalisation" &&
          currentPage !== "cart" && (
            <MobileBottomNav
              currentPage={currentPage}
              onNavigate={handleNavigate}
              onOpenCart={() => handleNavigate("cart")}
              onOpenAccount={handleAccountClick}
              onOpenBundleModal={openBundleModal}
              onToggleSearch={() => {
                setIsSearchOpen(true);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              cartCount={totalCartCount}
            />
          )}

        {/* Overlays load on their own, in the background: the page must not
            wait for them (it showed only a spinner for 3–4 s on first visit). */}
        <Suspense fallback={null}>
        <BundleBuilderModal
          isOpen={isBundleModalOpen}
          onClose={closeBundleModal}
          onAddToCart={handleAddToCart}
        />
        <CartDrawer
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          items={cartItems}
          onUpdateQuantity={handleUpdateCartQuantity}
          onRemoveItem={handleRemoveCartItem}
          onOpenLoginModal={() => setIsAccountOpen(true)}
          onAddToCart={handleAddToCart}
        />

        <AccountDrawerModal
          isOpen={isAccountOpen}
          onClose={() => setIsAccountOpen(false)}
          onSuccessLogin={() => {
            setIsAccountOpen(false);
            handleNavigate("account");
          }}
        />
        <ExitIntentPopup onNavigate={handleNavigate} />
        </Suspense>

        {/* 🛒 LUXURY FLOATING CART TOAST NOTIFICATION (APPROACH 1) */}
        {cartToast && (
          <div
            key={cartToast.id}
            className="on-dark fixed z-[9999999] left-1/2 -translate-x-1/2 bottom-20 sm:bottom-8 w-[92%] max-w-md rounded-[4px] border border-[#4f0e19]/60 bg-[#111111]/95 backdrop-blur-xl p-3 text-white shadow-[0_15px_35px_rgba(0,0,0,0.5)] flex items-center justify-between gap-3 animate-fadeIn transition-all"
          >
            <div className="flex items-center gap-3 min-w-0">
              {cartToast.img && (
                <div className="h-11 w-11 shrink-0 rounded-[4px] bg-white/10 p-1 border border-white/20 flex items-center justify-center overflow-hidden">
                  <img
                    src={cartToast.img}
                    alt="Cart item thumbnail"
                    className="h-full w-full object-contain"
                  />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-[color:var(--accent)] tracking-wide line-clamp-2">
                  {cartToast.message}
                </p>
                <p className="text-[10px] max-sm:text-[12px] text-white/70 font-medium">
                  {totalCartCount} item
                  {totalCartCount === 1 ? "" : "s"} in your bag
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                setCartToast(null);
                handleNavigate("cart");
              }}
              className="shrink-0 rounded-full bg-[#4f0e19] px-3.5 py-2 text-[10px] max-sm:text-[12px] sm:text-xs font-bold uppercase tracking-wider text-white hover:bg-[#6b1422] transition-all shadow-md cursor-pointer flex items-center gap-1"
            >
              <span>View Bag</span>
              <svg
                className="h-3 w-3"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M14 5l7 7m0 0l-7 7m7-7H3"
                />
              </svg>
            </button>
          </div>
        )}
      </Suspense>
    </div>
  );
}
