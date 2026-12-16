import { useState } from "react";
import { couponRule, SANTA_CODE } from "../utils/coupons";
import type { Bag } from "../utils/useBag";

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/**
 * The coupon field of the bag. Nothing is applied until the customer taps a
 * code or types one; then the code and what it takes off are shown here and
 * in the summary below.
 */
export default function CouponBox({ bag, id }: { bag: Bag; id: string }) {
  const [input, setInput] = useState("");
  const { coupon, couponInUse, couponOff, error, checking } = bag;
  const rule = couponRule(coupon);
  const submit = async () => {
    if (await bag.apply(input)) setInput("");
  };

  const chips = [
    { code: "PC100", text: "₹100 off above ₹999", ok: bag.subtotal >= 999 },
    { code: "PC200", text: "₹200 off above ₹1,999", ok: bag.subtotal >= 1999 },
    ...(couponRule(SANTA_CODE) ? [{ code: SANTA_CODE, text: "extra 7% off", ok: !bag.offer.buy3 }] : []),
  ];

  if (coupon)
    return (
      <div>
        <div className="flex items-center justify-between gap-3 rounded-lg border border-[#4f0e19]/35 bg-[#4f0e19]/[0.07] p-2.5">
          <div className="min-w-0 text-[13px] leading-snug">
            <p className="font-bold text-[#111]">
              {coupon}
              {couponInUse && <span className="ml-2 text-[#6b1422]">−{inr(couponOff)}</span>}
            </p>
            <p className="text-[12px] text-[#111]/65">
              {couponInUse
                ? bag.offerOn
                  ? "Added on top of your Christmas offer"
                  : "Applied to your bag"
                : rule?.extra
                  ? "Can't be added to 3 for ₹2,999"
                  : rule && bag.subtotal < rule.min
                    ? `Works on orders of ${inr(rule.min)} or more`
                    : "Not in use: your Christmas offer is applied"}
            </p>
          </div>
          <button type="button" onClick={bag.removeCoupon} className="min-h-[36px] shrink-0 rounded border border-red-200 bg-white px-3 text-[12px] font-bold text-red-600">
            Remove
          </button>
        </div>
        {bag.offerInstead && couponInUse && (
          <p className="mt-2 text-[12px] leading-snug text-[#111]/75">
            {bag.offerInstead}{" "}
            <button type="button" onClick={bag.removeCoupon} className="font-bold text-[#6b1422] underline underline-offset-2">
              Use the offer
            </button>
          </p>
        )}
      </div>
    );

  return (
    <details className="group" open={Boolean(error) || undefined}>
      <summary className="flex min-h-[40px] cursor-pointer list-none items-center justify-between text-[13px] font-bold text-[#111] [&::-webkit-details-marker]:hidden">
        Have a coupon? <span aria-hidden className="text-[17px] font-normal transition-transform group-open:rotate-45">+</span>
      </summary>
      <div className="space-y-2 pt-1">
      <div className="flex flex-wrap gap-1.5">
        {chips.map((c) => (
          <button
            key={c.code}
            type="button"
            onClick={() => bag.apply(c.code)}
            className={`min-h-[34px] rounded-lg border px-2.5 text-[12px] transition-colors ${
              c.ok ? "border-[#4f0e19]/60 bg-[#f2f2f0] text-[#4f0e19] hover:bg-[#4f0e19] hover:text-white" : "border-black/10 bg-black/5 text-black/45"
            }`}
          >
            <b>{c.code}</b> · {c.text}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-1.5">
        <input
          id={id}
          name={id}
          type="text"
          autoComplete="off"
          aria-label="Coupon code"
          placeholder="Enter a code"
          value={input}
          onChange={(e) => setInput(e.target.value.toUpperCase())}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          className="min-w-0 flex-1 rounded-lg border border-[#111]/20 bg-white px-3 py-2 text-[13px] font-semibold text-[#111] focus:border-[#4f0e19] focus:outline-none"
        />
        <button
          type="button"
          onClick={submit}
          disabled={checking}
          className="on-dark shrink-0 rounded-lg bg-[#111] px-4 py-2 text-[13px] font-bold text-white transition-colors hover:bg-[#4f0e19] disabled:opacity-60"
        >
          {checking ? "…" : "Apply"}
        </button>
      </div>
      {error && <p role="alert" className="text-[12px] font-medium text-red-600">{error}</p>}
      </div>
    </details>
  );
}

/** A bag line's price: a free gift reads its price struck out, then ₹0. */
export function LinePrice({ price, quantity, free = 0 }: { price: number; quantity: number; free?: number }) {
  const full = price * quantity;
  if (!free) return <>{inr(full)}</>;
  return (
    <>
      <s className="mr-1.5 font-medium text-[#111]/45">{inr(full)}</s>
      <span className="text-[#17643a]">{inr(price * (quantity - free))}</span>
    </>
  );
}

/** The 5% the checkout takes off when the order is paid online. */
export function PayOnlineNote() {
  return (
    <p className="rounded-lg bg-[#17643a]/10 px-3 py-2 text-[12.5px] leading-snug text-[#0f4a2a]">
      <b>5% off when you pay online.</b> UPI, cards, net banking or wallets. Taken off at checkout.
    </p>
  );
}
