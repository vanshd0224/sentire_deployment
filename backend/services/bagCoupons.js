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
  // Secret Santa: 7% more off, on top of the Christmas offers, in season
  SECRETSANTA: { min: 0, pct: 7, extra: true, seasonal: true },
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

// Build-Your-Own-Bundle: a bundle of 2 / 3 / 4 bottles takes this off,
// split across its bottles (as the bundle page prices them in the bag)
const BUNDLE_OFF = { 2: 150, 3: 250, 4: 400 };

/**
 * The discount for these cart lines ([{ variant_id, quantity }]) — bundle
 * bottles ([{ variant_id, quantity, bundleSize }]) and the bag's coupon —
 * as Shiprocket's cart_discount ({ coupon_code, amount }), or null.
 * Only a code the customer entered counts; none is applied for them. A normal
 * code takes the Christmas offer's place; an "extra" one (SECRETSANTA) goes on
 * top of it, except on "3 for ₹2,999", which nothing else goes with. As in the
 * bag, the coupon applies to the total after the bundle discount.
 * `choice` is the customer's pick in the bag: "offer" (the Christmas offer),
 * their coupon code, or nothing (the biggest saving).
 */
async function bagDiscount(code, lines, bundles = [], choice) {
  const entered = String(code || '').replace(/\s+/g, '').toUpperCase();
  const offerSeason = offers.inSeason();
  // the bag's code: a site code, or an influencer partner's code
  let rule = entered ? RULES[entered] || (await partners.partnerRule(entered)) : null;
  if (rule?.seasonal && !offerSeason) rule = null;
  if (!rule && !bundles.length && !offerSeason) return null;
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

    // the code on this much of the bag
    const couponOff = (on) => {
      if (!rule || on < rule.min) return 0;
      return Math.min(rule.pct ? Math.round((on * rule.pct) / 100) : rule.off, on);
    };

    // Christmas offers, on the bottles outside a bundle
    let offer = { amount: 0, buy3: false };
    if (offerSeason) {
      const bundled = new Map();
      for (const b of bundles) bundled.set(String(b.variant_id), (bundled.get(String(b.variant_id)) || 0) + b.quantity);
      const loose = lines
        .map((l) => ({ variant_id: l.variant_id, quantity: l.quantity - (bundled.get(String(l.variant_id)) || 0) }))
        .filter((l) => l.quantity > 0);
      offer = offers.bestOffer(loose, metas);
    }

    const pick = String(choice || '').trim().toUpperCase();
    const alone = couponOff(base);
    const names = [];
    let amount = bundleOff;
    if (rule?.extra && offer.amount && !offer.buy3 && base >= rule.min) {
      names.push('XMAS', entered);
      amount += offer.amount + couponOff(base - offer.amount);
    } else if (alone && (pick === entered || (pick !== 'OFFER' && alone > offer.amount) || !offer.amount)) {
      names.push(entered);
      amount += alone;
    } else if (offer.amount) {
      names.push(bundleOff ? 'XMAS' : 'XMAS-OFFER');
      amount += offer.amount;
    }
    if (bundleOff) names.push('BUNDLE');
    if (!amount) return null;
    return { coupon_code: names.join('+'), amount: Math.min(amount, subtotal) };
  } catch (error) {
    logger.warn('Bag discount not applied', { message: error.message });
    return null;
  }
}

module.exports = { bagDiscount };
