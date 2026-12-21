import { offerKind, OFFERS_ON } from "../utils/offers";

/**
 * On a product: the Christmas offer this bottle is part of, with the sale's
 * real end date, and the other offers underneath.
 */
export default function OfferBox({ size, price }: { size?: number; price?: number }) {
  if (!OFFERS_ON) return null;
  const kind = price ? offerKind({ size, price, quantity: 1 }) : null;
  const all = [
    "2 × 50 ml under ₹2,200 for ₹2,199",
    "2 × 50 ml of ₹2,200+ → Discovery Set free",
  ];
  return (
    <div
      className="mt-3 overflow-hidden rounded-xl text-[12.5px]"
      style={{ border: "1px solid rgba(201,162,74,.55)", background: "linear-gradient(135deg,#fff8e6,#fbecc4)" }}
    >
      <div className="flex items-center justify-between gap-2 px-3 py-2" style={{ background: "linear-gradient(90deg,#7d0f1f,#a3162b)", color: "#fff" }}>
        <span className="font-extrabold uppercase tracking-[0.08em] text-[11px]">🎄 Christmas sale is live</span>
        <span className="text-[11px] text-[#f5d68a]">Ends 6 Jan</span>
      </div>
      <div className="px-3 py-2.5 text-[#1a1206]">
        <p className="text-[14px] font-bold text-[#7d0f1f]">Any 3 × 50 ml for ₹2,999</p>
        <p className="mt-0.5">
          {kind === "low" || kind === "high"
            ? "Buying just this one? A 10 ml comes free with it."
            : kind === "mini"
              ? "This 10 ml is free when you buy a 50 ml."
              : "Choose a 50 ml and a 10 ml comes free with it."}
        </p>
        <p className="mt-1.5 flex items-center gap-2 text-[12px] font-semibold text-[#17643a]">
          <img src="/assets/offers/sample-strips.webp" alt="" width={32} height={32} loading="lazy" className="h-8 w-8 rounded-md object-cover" />
          Free perfume sample strips with every order
        </p>
        <details className="mt-1.5 text-[11.5px] text-[#1a1206]/75">
          <summary className="cursor-pointer py-1 font-semibold underline underline-offset-2">More offers</summary>
          <ul className="grid gap-0.5">
            {all.map((t) => (
              <li key={t}>• {t}</li>
            ))}
          </ul>
          <p className="mt-1.5">Your bag applies the best price by itself. 3 for ₹2,999 doesn’t come with a free 10 ml or Discovery Set.</p>
        </details>
      </div>
    </div>
  );
}
