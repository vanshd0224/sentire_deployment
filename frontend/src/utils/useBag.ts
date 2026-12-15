import { useEffect, useMemo, useState } from "react";
import { ALL_PERFUMES } from "../data/perfumes";
import { settleGifts } from "./autoGifts";
import { couponRule, lookupCoupon, normalize } from "./coupons";
import { chosenDiscount, discountOptions, readChoice, readCoupon, saveChoice, saveCoupon } from "./discountChoice";
import { bestOffer, freeQuantities } from "./offers";

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const SHIPPING_FREE_FROM = 999;
const SHIPPING_FEE = 50; // below ₹999 (the Shiprocket checkout charges its own setting: keep them the same)

/**
 * The bag's money, for the bag page and the side bag: the coupon, the one
 * discount that applies, which lines are free gifts, and the total.
 */
export function useBag(items: any[]) {
  const [coupon, setCoupon] = useState(readCoupon);
  const [choice, setChoice] = useState(readChoice);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  useEffect(() => {
    const sync = () => {
      setCoupon(readCoupon());
      setChoice(readChoice());
    };
    window.addEventListener("sentire:discount-choice", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("sentire:discount-choice", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const money = useMemo(() => {
    const full = items.reduce((s, i) => s + i.price * i.quantity, 0);
    const offer = bestOffer(items);
    const options = discountOptions(items, full, coupon, offer);
    const chosen = chosenDiscount(options, choice);
    const offerOn = Boolean(chosen?.offerAmount);
    // free gifts read ₹0 on their own line, so they're left out of the sums below
    const free = offerOn ? freeQuantities(items, offer) : items.map(() => 0);
    const gifts = items.reduce((s, i, n) => s + i.price * free[n], 0);
    const subtotal = full - gifts;
    const freeShipping = items.length > 0 && subtotal >= SHIPPING_FREE_FROM;
    const shipping = !items.length || freeShipping ? 0 : SHIPPING_FEE;

    // a coupon used in the offer's place: what the offer would have given
    let offerInstead: string | null = null;
    const offerReplaced = Boolean(chosen && !offerOn && !couponRule(chosen.id)?.extra);
    if (chosen && offerReplaced) {
      const settled = settleGifts(items, ALL_PERFUMES, true);
      const bag = settled?.items ?? items;
      const alt = bestOffer(bag);
      const altGifts = freeQuantities(bag, alt).reduce((s, q, n) => s + q * bag[n].price, 0);
      const more = alt.amount - altGifts - chosen.amount;
      if (more > 0) offerInstead = `Your Christmas offer saves ${inr(more)} more.`;
      else if (settled?.added.length) offerInstead = `Your Christmas offer gives you a free ${settled.added.map((g) => g.name).join(" and ")} instead.`;
    }

    return {
      subtotal,
      offer,
      options,
      chosen,
      offerOn,
      free,
      offerOff: (chosen?.offerAmount ?? 0) - gifts,
      couponOff: chosen?.couponAmount ?? 0,
      offerReplaced,
      offerInstead,
      freeShipping,
      shipping,
      total: Math.max(0, full - (chosen?.amount ?? 0) + shipping),
    };
  }, [items, coupon, choice]);

  const apply = async (raw: string): Promise<boolean> => {
    const code = normalize(raw);
    setError(null);
    if (!code || checking) return false;
    setChecking(true);
    // the site's codes, or an influencer's code (checked with our server)
    const rule = await lookupCoupon(code).finally(() => setChecking(false));
    if (!rule) setError("This code isn't valid");
    else if (money.subtotal < rule.min) setError(`${code} works on orders of ${inr(rule.min)} or more`);
    else if (rule.extra && money.offer.buy3) setError(`${code} can't be added to 3 for ₹2,999, which already saves you ${inr(money.offer.amount)}`);
    else {
      saveCoupon(code);
      return true;
    }
    return false;
  };

  return {
    ...money,
    coupon,
    couponInUse: Boolean(coupon && money.couponOff > 0),
    error,
    checking,
    apply,
    removeCoupon: () => {
      setError(null);
      saveCoupon(null);
    },
    choose: saveChoice,
  };
}

export type Bag = ReturnType<typeof useBag>;
