import { couponRule } from "./coupons";
import { currentDiscount, readChoice } from "./discountChoice";
import { bestOffer, DISCOVERY_PRICE, OFFERS_ON, type OfferLine } from "./offers";

/*
 * Christmas gifts go into the bag by themselves: the free Discovery Set
 * (with 2 luxe 50 ml) and a free 10 ml (with a 50 ml in no other offer).
 * The gifts are worked out again on every change of the bag:
 *  - a gift the customer takes out stays out (they can still add it back);
 *  - a gift that stops being free (they removed the bottle that earned it)
 *    comes out again, so nobody pays for a "free" gift;
 *  - a coupon used in place of the offer takes the gifts out too.
 */
const KEY = "sentire_gifts_declined"; // gifts the customer took out

type GiftLine = OfferLine & {
  id: string;
  productId: string;
  name: string;
  size: number;
  quantity: number;
  image?: string;
  img?: string;
  autoGift?: boolean;
};

type Catalog = { id: string; name: string; prices?: Record<number, number>; sizeImages?: Record<number, string[]>; img?: string }[];

function readKeys(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function writeKeys(keys: string[]) {
  try {
    if (keys.length) localStorage.setItem(KEY, JSON.stringify(keys));
    else localStorage.removeItem(KEY);
  } catch {}
}

const giftKey = (l: { productId: string }) => (l.productId === "discovery-set" ? "disc" : `mini:${l.productId}`);

/** The customer took this gift out of the bag: don't put it back. */
export function declineGift(item?: { productId: string; autoGift?: boolean }) {
  if (!item?.autoGift) return;
  const keys = readKeys();
  if (!keys.includes(giftKey(item))) writeKeys([...keys, giftKey(item)]);
}

/** The customer put a gift back in themselves. */
export function undeclineGift(item?: { productId?: string; autoGift?: boolean }) {
  if (!item?.autoGift || !item.productId) return;
  const k = giftKey({ productId: item.productId });
  writeKeys(readKeys().filter((x) => x !== k));
}

/** Does one of this gift take its full price off the bag? */
const isFree = (lines: OfferLine[], gift: OfferLine) =>
  bestOffer([...lines, { ...gift, quantity: 1 }]).amount - bestOffer(lines).amount >= gift.price;

function giftItem(productId: string, name: string, price: number, size: number, image: string) {
  return {
    id: `${productId}-${size}`,
    productId,
    name,
    price,
    size,
    quantity: 1,
    image,
    img: image,
    isPersonalised: false,
    engravingText: "",
    engravingDate: "",
    autoGift: true,
  };
}

const couponInPlaceOfOffer = (lines: OfferLine[]) => {
  const d = currentDiscount(lines);
  if (readChoice() !== d?.id) return false; // only a code the customer chose
  // an extra code (SECRETSANTA) alone on a bag keeps the gifts: it adds to them
  return Boolean(d && d.id !== "offer" && !d.offerAmount && !couponRule(d.id)?.extra);
};

/**
 * The bag with its free gifts settled, and the names of the gifts just
 * added; null when nothing changes.
 */
export function settleGifts<T extends GiftLine>(items: T[], catalog: Catalog, ignoreCoupon = false): { items: T[]; added: { name: string; image: string }[] } | null {
  if (!OFFERS_ON) return null;
  const autos = items.filter((i) => i.autoGift && i.quantity === 1);
  const keep = items.filter((i) => !(i.autoGift && i.quantity === 1));
  const present = new Set(autos.map(giftKey));
  const declined = new Set(readKeys());
  if (!keep.length) {
    writeKeys([]);
    return autos.length ? { items: [], added: [] } : null;
  }

  if (!ignoreCoupon && couponInPlaceOfOffer(keep)) return autos.length ? { items: keep, added: [] } : null;

  const next: T[] = [...keep];
  const has = (pid: string, size: number) => next.some((i) => i.productId === pid && i.size === size);
  const take = (gift: ReturnType<typeof giftItem>) => {
    const before = autos.find((a) => a.productId === gift.productId && a.size === gift.size);
    next.push((before || gift) as unknown as T);
  };

  const disc = giftItem("discovery-set", "SENTIRE Discovery Set (6 × 6ML)", DISCOVERY_PRICE, 36, "/discovery/studio/box-front.jpg");
  if (!declined.has("disc") && !has("discovery-set", 36) && isFree(next, disc)) take(disc);

  const seen = new Set<string>();
  for (const l of keep) {
    if (l.size !== 50 || seen.has(l.productId)) continue;
    seen.add(l.productId);
    const p = catalog.find((c) => c.id === l.productId);
    const price = p?.prices?.[10];
    if (!p || !price || declined.has(`mini:${p.id}`) || has(p.id, 10)) continue;
    const mini = giftItem(p.id, p.name, price, 10, p.sizeImages?.[10]?.[0] ?? p.img ?? "");
    if (isFree(next, mini)) take(mini);
  }

  const nowAutos = next.filter((i) => i.autoGift && i.quantity === 1);
  const nowKeys = nowAutos.map(giftKey);
  const same = nowKeys.length === present.size && nowKeys.every((k) => present.has(k));
  if (same) return null;
  const added = nowAutos.filter((a) => !present.has(giftKey(a))).map((a) => ({ name: a.productId === "discovery-set" ? "Discovery Set" : `${a.name} 10 ml`, image: a.image || "" }));
  return { items: next, added };
}
