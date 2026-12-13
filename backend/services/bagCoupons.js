const logger = require('../utils/logger');
const partners = require('./partners');
const offers = require('./offers');

/**
 * The website's bag coupons, so the discount a customer sees in the bag is
 * the one Shiprocket Checkout applies. Same rules as the bag
 * (frontend CartPage / CartDrawer couponDiscount) — keep them in step.
 * The amount is worked out here from our own catalog prices, never taken
 * from the browser.
 */
const RULES = {
  PC100: { min: 999, off: 100 },
  ANSH150: { min: 1249, off: 150 },
  BHAVYA150: { min: 1249, off: 150 },
  AV150: { min: 1249, off: 150 },
  AV50: { min: 499, off: 50 },
  TS150: { min: 1249, off: 150 },
  PC200: { min: 1999, off: 200 },
  TEST99: { min: 0, off: 99 },
};

const CATALOG_URL = process.env.SR_CATALOG_URL || 'https://sentirebypc.com/api/sr/seller/products';
const CATALOG_TTL = 10 * 60 * 1000;
let prices = null; // variant id -> price
let metas = null; // variant id -> { handle, title, price }
let pricesAt = 0;

async function variantPrices() {
  if (prices && Date.now() - pricesAt < CATALOG_TTL) return prices;
  const res = await fetch(CATALOG_URL);
  const data = await res.json();
  const map = new Map();
  const meta = new Map();
  for (const p of data?.data?.products || []) {
    for (const v of p.variants || []) {
      map.set(String(v.id), Number(v.price));
      meta.set(String(v.id), { handle: p.handle, title: String(v.title || ''), price: Number(v.price) });
    }
  }
  if (!map.size) throw new Error('Catalog has no prices');
  prices = map;
  metas = meta;
  pricesAt = Date.now();
  return prices;
}

// public codes anyone can use; with a bag coupon, the best one applies
const PUBLIC = ['PC100', 'PC200'];

// Build-Your-Own-Bundle: a bundle of 2 / 3 / 4 bottles takes this off,
// split across its bottles (as the bundle page prices them in the bag)
const BUNDLE_OFF = { 2: 150, 3: 250, 4: 400 };

/**
 * The discount for these cart lines ([{ variant_id, quantity }]) — bundle
 * bottles ([{ variant_id, quantity, bundleSize }]) and the bag's coupon —
 * as Shiprocket's cart_discount ({ coupon_code, amount }), or null.
 * Shiprocket locks the checkout to that one discount (its own coupon list
 * can't replace it), so the coupon part is the best of the customer's code
 * and the public codes they qualify for; the code they entered is still
 * kept on the order (requested_coupon). As in the bag, the coupon applies
 * to the total after the bundle discount.
 * `choice` is the customer's pick in the bag: "offer" (the Christmas offer),
 * one coupon code, or nothing (the biggest saving).
 */
async function bagDiscount(code, lines, bundles = [], choice) {
  const entered = String(code || '').trim().toUpperCase();
  // the bag's code: a site code, or an influencer partner's code
  const enteredRule = entered ? RULES[entered] || (await partners.partnerRule(entered)) : null;
  const offerSeason = offers.inSeason();
  if (!enteredRule && !bundles.length && !offerSeason) return null;
  try {
    const map = await variantPrices();
    let subtotal = 0;
    for (const l of lines) {
      const price = map.get(String(l.variant_id));
      if (!Number.isFinite(price)) return null; // unknown item: don't guess
      subtotal += price * l.quantity;
    }
    let bundleOff = 0;
    for (const b of bundles) {
      const off = BUNDLE_OFF[b.bundleSize];
      if (off) bundleOff += Math.round(off / b.bundleSize) * b.quantity;
    }
    bundleOff = Math.min(bundleOff, subtotal);
    const base = subtotal - bundleOff;

    // The checkout is locked to what we send, so a bundle also gets the best
    // public code it qualifies for (Shiprocket lists PC100/PC200, and
    // tapping them there wouldn't work).
    const pick = String(choice || '').trim().toUpperCase();
    const wantsOffer = pick === 'OFFER' && offerSeason;
    let best = null;
    let candidates = enteredRule ? [entered, ...PUBLIC.filter((p) => p !== entered)] : PUBLIC;
    // a picked coupon: only that one (and only one the customer can use)
    if (pick && !wantsOffer && candidates.includes(pick)) candidates = [pick];
    if (wantsOffer) candidates = [];
    for (const c of candidates) {
      const rule = c === entered ? enteredRule : RULES[c];
      if (base < rule.min) continue;
      const amount = Math.min(rule.off, base);
      if (!best || amount > best.amount) best = { coupon_code: c, amount };
    }
    let amount = bundleOff + (best ? best.amount : 0);

    // Christmas offers on the bottles outside a bundle; they don't add to a
    // coupon, so the customer gets whichever saves more (as in the bag)
    const pickedCoupon = pick && !wantsOffer && candidates.length === 1 && candidates[0] === pick;
    if (offerSeason && !pickedCoupon) {
      const bundled = new Map();
      for (const b of bundles) bundled.set(String(b.variant_id), (bundled.get(String(b.variant_id)) || 0) + b.quantity);
      const loose = lines
        .map((l) => ({ variant_id: l.variant_id, quantity: l.quantity - (bundled.get(String(l.variant_id)) || 0) }))
        .filter((l) => l.quantity > 0);
      const offerOff = Math.min(offers.bestOffer(loose, metas), subtotal);
      if (offerOff > (best ? best.amount : 0) || (wantsOffer && offerOff > 0)) {
        amount = bundleOff + offerOff;
        if (!amount) return null;
        return { coupon_code: bundleOff ? 'XMAS+BUNDLE' : 'XMAS-OFFER', amount: Math.min(amount, subtotal) };
      }
    }
    if (!amount) return null;
    const label = best ? (bundleOff ? `${best.coupon_code}+BUNDLE` : best.coupon_code) : 'BUNDLE';
    return { coupon_code: label, amount };
  } catch (error) {
    logger.warn('Bag discount not applied', { message: error.message });
    return null;
  }
}

module.exports = { bagDiscount };
