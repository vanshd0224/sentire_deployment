import { couponDiscount, couponRule, normalize } from "./coupons";
import { bestOffer, type OfferLine, type OfferResult } from "./offers";

/*
 * What comes off the bag. The Christmas offer applies by itself; a coupon
 * only when the customer enters one, and then it's the discount they get:
 *  - a normal code (PC100, PC200, a creator's code) takes the offer's place;
 *  - an "extra" code (none right now) goes on top of the offer, except on
 *    "3 for ₹2,999", which nothing else goes with.
 * The checkout server applies the same rules (backend/services/bagCoupons.js).
 */
export type DiscountOption = {
  id: string; // "offer", or a coupon code
  label: string;
  detail: string;
  amount: number;
  offerAmount: number; // the part of it that is the Christmas offer
  couponAmount: number; // and the part that is the coupon
};

const KEY = "sentire_discount_choice";
const COUPON_KEY = "sentire_applied_coupon";

/** Every discount this bag can take: the offer, the entered code, or both together. */
export function discountOptions(lines: OfferLine[], subtotal: number, entered?: string | null, offer: OfferResult = bestOffer(lines)): DiscountOption[] {
  const out: DiscountOption[] = [];
  const code = normalize(entered);
  const rule = couponRule(code);
  if (rule?.extra && offer.amount > 0 && !offer.buy3 && subtotal >= rule.min) {
    const extra = couponDiscount(code, subtotal - offer.amount);
    return [{ id: code, label: `Coupon ${code}`, detail: "On top of your Christmas offer", amount: offer.amount + extra, offerAmount: offer.amount, couponAmount: extra }];
  }
  if (offer.amount > 0)
    out.push({ id: "offer", label: "Christmas offer", detail: offer.parts.join(" + "), amount: offer.amount, offerAmount: offer.amount, couponAmount: 0 });
  // the bag must reach the code's minimum without the free gifts (they leave when it's used)
  const gifts = lines.reduce((s, l) => s + (l.autoGift && l.quantity === 1 ? l.price : 0), 0);
  const amount = code && subtotal - gifts >= (rule?.min ?? 0) ? couponDiscount(code, subtotal) : 0;
  if (amount > 0) out.push({ id: code, label: `Coupon ${code}`, detail: "Your code", amount, offerAmount: 0, couponAmount: amount });
  out.sort((a, b) => b.amount - a.amount);
  return rule?.extra ? out.slice(0, 1) : out; // on "3 for ₹2,999": whichever saves more
}

/** The customer's pick if it still applies, else the biggest saving. */
export function chosenDiscount(options: DiscountOption[], choice: string | null): DiscountOption | null {
  return options.find((o) => o.id === choice) || options[0] || null;
}

/** The discount a bag gets right now, from what's saved on this device. */
export function currentDiscount(lines: OfferLine[]): DiscountOption | null {
  const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0);
  return chosenDiscount(discountOptions(lines, subtotal, readCoupon()), readChoice());
}

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
export const readChoice = () => read(KEY);
export const readCoupon = () => read(COUPON_KEY);

function write(key: string, v: string | null) {
  try {
    if (v) localStorage.setItem(key, v);
    else localStorage.removeItem(key);
  } catch {}
}
// a withdrawn code still saved in someone's bag comes off it
if (normalize(readCoupon()) === "SECRETSANTA") {
  write(COUPON_KEY, null);
  write(KEY, null);
}
const changed = () => window.dispatchEvent(new Event("sentire:discount-choice"));

export function saveChoice(id: string | null) {
  write(KEY, id);
  changed();
}

/** Enter a coupon (it becomes the discount), or take it off (null). */
export function saveCoupon(code: string | null) {
  write(COUPON_KEY, code);
  write(KEY, code);
  changed();
}
