import { couponDiscount } from "./coupons";
import { bestOffer, type OfferLine } from "./offers";

/*
 * The bag takes one discount: the Christmas offer or one coupon (they don't
 * add up). It picks the biggest saving, and the customer can pick another.
 * The checkout server applies the same choice (backend/services/bagCoupons.js).
 */
export type DiscountOption = {
  id: string; // "offer", or a coupon code
  label: string;
  detail: string;
  amount: number;
};

const PUBLIC = ["PC100", "PC200"];
const KEY = "sentire_discount_choice";

export function discountOptions(lines: OfferLine[], subtotal: number, entered?: string | null): DiscountOption[] {
  const out: DiscountOption[] = [];
  const offer = bestOffer(lines);
  if (offer.amount > 0) out.push({ id: "offer", label: "Christmas offer", detail: offer.parts.join(" + "), amount: offer.amount });
  const code = String(entered || "").trim().toUpperCase();
  for (const c of [...new Set([code, ...PUBLIC].filter(Boolean))]) {
    const amount = couponDiscount(c, subtotal);
    if (amount > 0) out.push({ id: c, label: `Coupon ${c}`, detail: c === code ? "Your code" : "Open to everyone", amount });
  }
  return out.sort((a, b) => b.amount - a.amount);
}

/** The customer's pick if it still applies, else the biggest saving. */
export function chosenDiscount(options: DiscountOption[], choice: string | null): DiscountOption | null {
  return options.find((o) => o.id === choice) || options[0] || null;
}

export function readChoice(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function saveChoice(id: string | null) {
  try {
    if (id) localStorage.setItem(KEY, id);
    else localStorage.removeItem(KEY);
    window.dispatchEvent(new Event("sentire:discount-choice"));
  } catch {}
}
