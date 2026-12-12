import { isChristmasSeason } from "../config/season";

/*
 * Christmas hamper offers. The bag works out the best saving here, and the
 * checkout server applies the same rules (backend/services/offers.js), so
 * keep the two in step.
 *
 *  - Buy 3 for ₹2999 / Buy 2 for ₹2199: 50 ml bottles priced up to ₹1,700
 *  - Buy 2 of the ₹1,900+ 50 ml bottles: a Discovery Set free
 *  - Every 50 ml bottle not in another offer: one 10 ml free
 * Each bottle counts towards one offer; the bag picks the cheapest total.
 * Offers don't add to coupons: the bag uses whichever saves more.
 */

export const OFFERS_ON = isChristmasSeason();

export const LOW_MAX = 1700; // "around ₹1,500" 50 ml bottles
export const HIGH_MIN = 1900; // "around ₹2,000" 50 ml bottles
export const BUY3 = 2999;
export const BUY2 = 2199;
export const DISCOVERY_PRICE = 549;

export type OfferLine = {
  productId?: string;
  size?: number;
  price: number;
  quantity: number;
  bundleSize?: number;
};

type Kind = "low" | "high" | "mini" | "disc" | null;

export function offerKind(l: OfferLine): Kind {
  if (l.bundleSize) return null;
  if (l.productId === "discovery-set") return "disc";
  if (l.size === 50 && l.price <= LOW_MAX) return "low";
  if (l.size === 50 && l.price >= HIGH_MIN) return "high";
  if (l.size === 10) return "mini";
  return null;
}

export type OfferResult = {
  amount: number;
  parts: string[];
};

function units(lines: OfferLine[], kind: Kind) {
  const out: number[] = [];
  for (const l of lines) if (offerKind(l) === kind) for (let i = 0; i < l.quantity; i++) out.push(l.price);
  return out.sort((a, b) => b - a);
}

/** The best Christmas-offer saving for these bag lines. */
export function bestOffer(lines: OfferLine[]): OfferResult {
  const none = { amount: 0, parts: [] };
  if (!OFFERS_ON) return none;
  const low = units(lines, "low");
  const high = units(lines, "high");
  const mini = units(lines, "mini");
  const disc = units(lines, "disc");
  const sum = (a: number[], n: number) => a.slice(0, n).reduce((s, x) => s + x, 0);

  let best: OfferResult = none;
  for (let a = 0; a * 3 <= low.length; a++) {
    for (let b = 0; a * 3 + b * 2 <= low.length; b++) {
      const used = a * 3 + b * 2;
      const groupSave = sum(low, used) - a * BUY3 - b * BUY2;
      for (let c = 0; c * 2 <= high.length; c++) {
        const freeDisc = Math.min(c, disc.length);
        const discSave = sum(disc, freeDisc);
        const rest = low.length - used + high.length - c * 2;
        const freeMini = Math.min(rest, mini.length);
        const miniSave = sum(mini, freeMini);
        const amount = Math.round(groupSave + discSave + miniSave);
        if (amount > best.amount) {
          const parts: string[] = [];
          if (a) parts.push(`${a > 1 ? `${a} × ` : ""}Buy 3 for ₹${BUY3}`);
          if (b) parts.push(`${b > 1 ? `${b} × ` : ""}Buy 2 for ₹${BUY2}`);
          if (freeDisc) parts.push(`${freeDisc > 1 ? `${freeDisc} ` : ""}Discovery Set free`);
          if (freeMini) parts.push(`${freeMini} × 10 ml free`);
          best = { amount, parts };
        }
      }
    }
  }
  return best;
}

/** One short nudge towards the next offer, or null. */
export function offerNudge(lines: OfferLine[]): { text: string; addDiscovery?: boolean } | null {
  if (!OFFERS_ON) return null;
  const n = (k: Kind) => lines.filter((l) => offerKind(l) === k).reduce((s, l) => s + l.quantity, 0);
  const low = n("low");
  const high = n("high");
  const disc = n("disc");
  if (high >= 2 && disc < Math.floor(high / 2)) return { text: "Your Discovery Set is free! Add it to the bag 🎁", addDiscovery: true };
  if (low % 3 === 2) return { text: `Add one more 50 ml and get all three for ₹${BUY3} 🎄` };
  if (low % 3 === 1 && low < 3) return { text: `Add one more 50 ml and get both for ₹${BUY2} 🎄` };
  if (high % 2 === 1) return { text: "Add another 50 ml luxe bottle and get a Discovery Set free 🎁" };
  if (low + high === 0) return { text: `Christmas offers: 3 × 50 ml for ₹${BUY3} · 2 for ₹${BUY2} · free 10 ml with any 50 ml` };
  return null;
}

/** The posters, in order. */
export const OFFER_POSTERS = [
  {
    id: "buy3",
    kicker: "Christmas hamper",
    title: "Buy 3",
    price: `for ₹${BUY3.toLocaleString("en-IN")}`,
    sub: "Any three 50 ml extraits, from Calantha to Mirai. Worth up to ₹4,865.",
    cta: "Build your hamper",
    tint: "#0e2a1d",
    accent: "#f5d68a",
  },
  {
    id: "buy2",
    kicker: "For the two of you",
    title: "Buy 2",
    price: `for ₹${BUY2.toLocaleString("en-IN")}`,
    sub: "Any two 50 ml extraits, his and hers, tied with one ribbon.",
    cta: "Pick a pair",
    tint: "#0f2340",
    accent: "#d7e6ff",
  },
  {
    id: "disc-free",
    kicker: "Santa's surprise",
    title: "Buy 2,",
    price: "Discovery Set free",
    sub: "Two of our luxe 50 ml (Midnight, Herrlich, 0809, White Oud) and six more scents on us.",
    cta: "Unwrap the offer",
    tint: "#4a0710",
    accent: "#ffe08a",
  },
  {
    id: "mini-free",
    kicker: "A little extra",
    title: "Buy any 50 ml,",
    price: "get a 10 ml free",
    sub: "A travel spray for the stocking, with every 50 ml bottle.",
    cta: "Shop 50 ml",
    tint: "#2a160a",
    accent: "#ffc98a",
  },
] as const;

/** The Christmas offer a bottle of this size and price is part of, for badges. */
export function offerBadge(size?: number, price?: number): { tag: string; line: string; hot?: boolean } | null {
  if (!OFFERS_ON || !price) return null;
  const kind = offerKind({ size, price, quantity: 1 });
  if (kind === "low") return { tag: `3 for ₹${BUY3.toLocaleString("en-IN")}`, line: `Any 3 for ₹2,999 · any 2 for ₹2,199` };
  if (kind === "high") return { tag: "🎁 Free Discovery Set", line: "Buy any 2 luxe 50 ml: Discovery Set (₹549) free", hot: true };
  if (kind === "mini") return { tag: "Free with 50 ml", line: "Free with every 50 ml bottle" };
  return null;
}

/**
 * A 10 ml that would be free if added now: the 10 ml of a 50 ml already in
 * the bag, picked so the bag's saving grows by its whole price. Null if none.
 */
export function freeMiniPick<P extends { id: string; name: string; prices?: Record<number, number>; sizeImages?: Record<number, string[]>; img?: string }>(
  lines: OfferLine[],
  catalog: P[],
): { product: P; price: number } | null {
  if (!OFFERS_ON) return null;
  const now = bestOffer(lines).amount;
  const seen = new Set<string>();
  for (const l of lines) {
    if (l.size !== 50 || !l.productId || seen.has(l.productId)) continue;
    seen.add(l.productId);
    const p = catalog.find((c) => c.id === l.productId);
    const price = p?.prices?.[10];
    if (!p || !price) continue;
    const next = bestOffer([...lines, { productId: p.id, size: 10, price, quantity: 1 }]).amount;
    if (next - now >= price) return { product: p, price };
  }
  return null;
}
