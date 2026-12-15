import { useState } from "react";
import type { Bag } from "../utils/useBag";

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/**
 * The discount lines of the bag: the Christmas offer and / or the coupon.
 * When the bag has both and takes one of them, "Change" switches.
 */
export default function DiscountRow({ bag }: { bag: Bag }) {
  const [open, setOpen] = useState(false);
  const { chosen, options } = bag;
  if (!chosen) return null;
  const rows = [
    ...(bag.offerOff > 0 ? [{ label: "Christmas offer", off: bag.offerOff }] : []),
    ...(bag.couponOff > 0 ? [{ label: `Coupon ${bag.coupon}`, off: bag.couponOff }] : []),
  ];
  return (
    <div className="space-y-2 text-[12px] text-[#6b1422]">
      {rows.map((r, i) => (
        <div key={r.label} className="flex items-baseline justify-between gap-2 font-semibold">
          <span>
            {r.label}
            {i === 0 && options.length > 1 && (
              <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="ml-2 text-[11.5px] underline underline-offset-2">
                {open ? "Done" : "Change"}
              </button>
            )}
          </span>
          <span>−{inr(r.off)}</span>
        </div>
      ))}
      {open && options.length > 1 && (
        <div role="radiogroup" aria-label="Choose your discount" className="space-y-1.5">
          <p className="text-[11.5px] text-[#111]/65">One of these per order. Pick the one you want:</p>
          {options.map((o) => {
            const on = o.id === chosen.id;
            return (
              <label key={o.id} className={`flex cursor-pointer items-start gap-2 rounded-lg border px-2.5 py-2 text-[#111] ${on ? "border-[#6b1422] bg-[#6b1422]/[0.06]" : "border-black/10"}`}>
                <input type="radio" name="sentire-discount" checked={on} onChange={() => bag.choose(o.id)} className="mt-0.5 accent-[#6b1422]" />
                <span className="flex-1">
                  <b className="font-semibold">{o.label}</b>
                  <span className="block text-[11.5px] text-[#111]/65">{o.detail}</span>
                </span>
                <b className="text-[#6b1422]">−{inr(o.amount)}</b>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}
