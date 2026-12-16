import { isChristmasSeason } from "../config/season";

/*
 * Christmas hamper offers. The bag works out the best saving here, and the
 * checkout server applies the same rules (backend/services/offers.js), so
 * keep the two in step.
 *
 *  - Buy 3 for ₹2999: any 50 ml bottles. An order on it gets no free
 *    Discovery Set or 10 ml.
 *  - Buy 2 for ₹2199: 50 ml bottles under ₹2,200
 *  - Buy 2 of the ₹2,200+ 50 ml bottles: a Discovery Set free
 *  - Every 50 ml bottle not in another offer: one 10 ml free
 * Each bottle counts towards one offer; the bag picks the cheapest total.
 * Offers don't add to coupons: the bag uses whichever saves more.
 */

export const OFFERS_ON = isChristmasSeason();

export const HIGH_MIN = 2200; // 50 ml from ₹2,200: two of them earn a Discovery Set
export const LOW_MAX = HIGH_MIN - 1; // 50 ml under ₹2,200: two for ₹2,199
export const BUY3 = 2999;
export const BUY2 = 2199;
export const DISCOVERY_PRICE = 549;
const CHEAPEST_50 = 1085; // our cheapest 50 ml (Calantha, Deep Crush)

export type OfferLine = {
  productId?: string;
  size?: number;
  price: number;
  quantity: number;
  bundleSize?: number;
  isPersonalised?: boolean;
  autoGift?: boolean; // put in the bag as a free gift
};

const ENGRAVING = 200; // in an engraved bottle's price; the offers don't cover it
const bottlePrice = (l: OfferLine) => (l.isPersonalised ? l.price - ENGRAVING : l.price);

type Kind = "low" | "high" | "mini" | "disc" | null;

export function offerKind(l: OfferLine): Kind {
  if (l.bundleSize) return null;
  if (l.productId === "discovery-set") return "disc";
  if (l.size === 50) return bottlePrice(l) >= HIGH_MIN ? "high" : "low";
  if (l.size === 10) return "mini";
  return null;
}

export type OfferResult = {
  amount: number;
  parts: string[];
  buy3?: boolean; // the order is on "3 for ₹2,999": nothing else goes with it
  freeDisc?: number; // Discovery Sets and 10 ml that are free
  freeMini?: number;
};

function units(lines: OfferLine[], kind: Kind) {
  const out: number[] = [];
  for (const l of lines) if (offerKind(l) === kind) for (let i = 0; i < l.quantity; i++) out.push(bottlePrice(l));
  return out.sort((a, b) => b - a);
}

/** The best Christmas-offer saving for these bag lines. */
export function bestOffer(lines: OfferLine[]): OfferResult {
  const none: OfferResult = { amount: 0, parts: [] };
  if (!OFFERS_ON) return none;
  const low = units(lines, "low");
  const high = units(lines, "high");
  const mini = units(lines, "mini");
  const disc = units(lines, "disc");
  const sum = (a: number[], n: number) => a.slice(0, n).reduce((s, x) => s + x, 0);

  let best: OfferResult = none;
  // Buy 3 takes the dearest bottles (any 50 ml); the rest can pair up
  const fifty = [...low.map((p) => ({ p, low: true })), ...high.map((p) => ({ p, low: false }))].sort((x, y) => y.p - x.p);
  for (let a = 0; a * 3 <= fifty.length; a++) {
    const left = fifty.slice(a * 3);
    const leftLow = left.filter((u) => u.low).map((u) => u.p);
    const leftHigh = left.length - leftLow.length;
    const buy3Save = fifty.slice(0, a * 3).reduce((s, u) => s + u.p, 0) - a * BUY3;
    for (let b = 0; b * 2 <= leftLow.length; b++) {
      const groupSave = buy3Save + sum(leftLow, b * 2) - b * BUY2;
      // an order on "3 for 2999" gets no free Discovery Set or 10 ml
      for (let c = 0; c * 2 <= (a ? 0 : leftHigh); c++) {
        const freeDisc = a ? 0 : Math.min(c, disc.length);
        const discSave = sum(disc, freeDisc);
        const rest = leftLow.length - b * 2 + leftHigh - c * 2;
        const freeMini = a ? 0 : Math.min(rest, mini.length);
        const miniSave = sum(mini, freeMini);
        const amount = Math.round(groupSave + discSave + miniSave);
        if (amount > best.amount) {
          const parts: string[] = [];
          if (a) parts.push(`${a > 1 ? `${a} × ` : ""}Buy 3 for ₹${BUY3}`);
          if (b) parts.push(`${b > 1 ? `${b} × ` : ""}Buy 2 for ₹${BUY2}`);
          if (freeDisc) parts.push(`${freeDisc > 1 ? `${freeDisc} ` : ""}Discovery Set free`);
          if (freeMini) parts.push(`${freeMini} × 10 ml free`);
          best = { amount, parts, buy3: a > 0, freeDisc, freeMini };
        }
      }
    }
  }
  return best;
}

/** How many of each bag line are free gifts under this offer (the dearest first). */
export function freeQuantities(lines: OfferLine[], offer: OfferResult): number[] {
  const out = lines.map(() => 0);
  const give = (kind: Kind, count = 0) => {
    const order = lines.map((l, i) => ({ l, i })).filter((x) => offerKind(x.l) === kind).sort((x, y) => y.l.price - x.l.price);
    for (const { l, i } of order) {
      out[i] = Math.min(count, l.quantity);
      count -= out[i];
    }
  };
  give("disc", offer.freeDisc);
  give("mini", offer.freeMini);
  return out;
}

/** One short nudge towards the next offer, or null. */
export function offerNudge(lines: OfferLine[]): { text: string; addDiscovery?: boolean; swap?: boolean } | null {
  if (!OFFERS_ON) return null;
  const n = (k: Kind) => lines.filter((l) => offerKind(l) === k).reduce((s, l) => s + l.quantity, 0);
  const low = n("low");
  const high = n("high");
  const disc = n("disc");
  const fifty = low + high;
  const onBuy3 = bestOffer(lines).parts.some((p) => p.includes("Buy 3"));
  if (!onBuy3 && high >= 2 && disc < Math.floor(high / 2)) {
    // free outright, or only in place of two free 10 ml (each bottle counts once)
    const withDisc = bestOffer([...lines, { productId: "discovery-set", size: 36, price: DISCOVERY_PRICE, quantity: 1 }]).amount;
    if (withDisc - bestOffer(lines).amount >= DISCOVERY_PRICE) return { text: "Your Discovery Set is free! Add it to the bag 🎁", addDiscovery: true };
    return { text: "Prefer the Discovery Set? Take it free in place of two free 10 ml 🎁", addDiscovery: true, swap: true };
  }
  if (fifty % 3 === 2) return { text: `Add one more 50 ml and get all three for ₹${BUY3.toLocaleString("en-IN")} 🎄` };
  if (fifty === 1 && low === 1) {
    // a pair for ₹2,199 only saves if this bottle plus the cheapest one cost more
    const p = lines.find((l) => offerKind(l) === "low")?.price ?? 0;
    if (p + CHEAPEST_50 > BUY2) return { text: `Add one more 50 ml under ₹2,200 and get both for ₹${BUY2.toLocaleString("en-IN")} 🎄` };
    return { text: `Add two more 50 ml and get all three for ₹${BUY3.toLocaleString("en-IN")} 🎄` };
  }
  if (fifty === 1 && high === 1) return { text: "Add another 50 ml of ₹2,200 or more and get a Discovery Set free 🎁" };
  if (fifty === 0) return { text: `Christmas offers: any 3 × 50 ml for ₹${BUY3.toLocaleString("en-IN")} · free 10 ml with a 50 ml` };
  return null;
}

/** The posters, in order. */
export const OFFER_POSTERS = [
  {
    id: "buy3",
    kicker: "Christmas hamper",
    title: "Buy 3",
    price: `for ₹${BUY3.toLocaleString("en-IN")}`,
    sub: "Any three 50 ml extraits, from Calantha to White Oud. Worth up to ₹8,667.",
    cta: "Build your hamper",
    tint: "#0e2a1d",
    accent: "#f5d68a",
  },
  {
    id: "buy2",
    kicker: "For the two of you",
    title: "Buy 2",
    price: `for ₹${BUY2.toLocaleString("en-IN")}`,
    sub: "Any two 50 ml extraits under ₹2,200, his and hers, tied with one ribbon.",
    cta: "Pick a pair",
    tint: "#0f2340",
    accent: "#d7e6ff",
  },
  {
    id: "disc-free",
    kicker: "Santa's surprise",
    title: "Buy 2,",
    price: "Discovery Set free",
    sub: "Two of our ₹2,200+ 50 ml (0809, White Oud) and six more scents on us.",
    cta: "Unwrap the offer",
    tint: "#4a0710",
    accent: "#ffe08a",
  },
  {
    id: "mini-free",
    kicker: "A little extra",
    title: "Buy any 50 ml,",
    price: "get a 10 ml free",
    sub: "A travel spray for the stocking, with a 50 ml bottle.",
    cta: "Shop 50 ml",
    tint: "#2a160a",
    accent: "#ffc98a",
  },
] as const;

/** The Christmas offer a bottle of this size and price is part of, for badges. */
export function offerBadge(size?: number, price?: number): { tag: string; line: string; hot?: boolean } | null {
  if (!OFFERS_ON || !price) return null;
  const kind = offerKind({ size, price, quantity: 1 });
  if (kind === "low") return { tag: `3 for ₹${BUY3.toLocaleString("en-IN")}`, line: `Any 3 × 50 ml for ₹2,999 · 2 under ₹2,200 for ₹2,199` };
  if (kind === "high") return { tag: "🎁 Free Discovery Set", line: "Any 3 × 50 ml for ₹2,999 · 2 of ₹2,200+: Discovery Set (₹549) free", hot: true };
  if (kind === "mini") return { tag: "Free with 50 ml", line: "Free with a 50 ml bottle" };
  return null;
}

type GiftProduct = { id: string; name: string; sizes?: number[]; outOfStockSizes?: number[]; prices?: Record<number, number>; sizeImages?: Record<number, string[]>; img?: string };

// a random number per bag, kept on this device so the gifts don't change on every click
const GIFT_SEED = "sentire_gift_seed";
let seedHere = 0;
function giftSeed(): number {
  try {
    const saved = Number(localStorage.getItem(GIFT_SEED));
    if (saved) return saved;
  } catch {}
  seedHere ||= 1 + Math.floor(Math.random() * 1e9);
  try {
    localStorage.setItem(GIFT_SEED, String(seedHere));
  } catch {}
  return seedHere;
}
// scents the customer asked for as their free 10 ml, in place of ours
const GIFT_PICKS = "sentire_gift_picks";
function giftPicks(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(GIFT_PICKS) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
export function saveGiftPicks(ids: string[]) {
  try {
    localStorage.setItem(GIFT_PICKS, JSON.stringify(ids));
  } catch {}
}
/** The bag was emptied: the next one gets other gifts. */
export function newGiftSeed() {
  seedHere = 0;
  try {
    localStorage.removeItem(GIFT_SEED);
    localStorage.removeItem(GIFT_PICKS);
  } catch {}
}
function shuffleKey(id: string, seed: number) {
  let h = seed >>> 0;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
  return (h ^ (h >>> 13)) >>> 0;
}

/**
 * The free 10 ml this bag gets: one for each 50 ml, picked at random from
 * our main perfumes, and never a scent the customer is already buying.
 */
export function giftMinis<P extends GiftProduct>(lines: OfferLine[], catalog: P[]): P[] {
  const bottles = lines.filter((l) => offerKind(l) === "low" || offerKind(l) === "high").reduce((s, l) => s + l.quantity, 0);
  return bottles ? giftChoices(lines, catalog).slice(0, bottles) : [];
}

/** Every scent the free 10 ml can be, the ones this bag gets first. */
export function giftChoices<P extends GiftProduct>(lines: OfferLine[], catalog: P[]): P[] {
  const bought = new Set(lines.filter((l) => !(l.autoGift && l.quantity === 1)).map((l) => l.productId));
  const seed = giftSeed();
  const picks = giftPicks();
  const rank = (id: string) => (picks.includes(id) ? picks.indexOf(id) : picks.length);
  return catalog
    .filter((p) => p.prices?.[10] && p.sizes?.includes(50) && p.sizes.includes(10) && !p.outOfStockSizes?.includes(10) && !bought.has(p.id))
    .sort((a, b) => rank(a.id) - rank(b.id) || shuffleKey(a.id, seed) - shuffleKey(b.id, seed));
}

/** A free 10 ml the bag has earned but doesn't hold (the customer took it out), or null. */
export function freeMiniPick<P extends GiftProduct>(lines: OfferLine[], catalog: P[]): { product: P; price: number } | null {
  if (!OFFERS_ON) return null;
  const now = bestOffer(lines).amount;
  for (const p of giftMinis(lines, catalog)) {
    const price = p.prices![10];
    if (lines.some((l) => l.productId === p.id && l.size === 10)) continue;
    const next = bestOffer([...lines, { productId: p.id, size: 10, price, quantity: 1 }]).amount;
    if (next - now >= price) return { product: p, price };
  }
  return null;
}
