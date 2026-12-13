import { offerBadge, OFFERS_ON } from "../utils/offers";

/**
 * On a product: the Christmas offer this bottle is part of, with the sale's
 * real end date, and the other offers underneath.
 */
export default function OfferBox({ size, price }: { size?: number; price?: number }) {
  if (!OFFERS_ON) return null;
  const mine = offerBadge(size, price);
  const all = [
    "Any 3 × 50 ml for ₹2,999",
    "2 × 50 ml under ₹2,200 for ₹2,199",
    "2 × 50 ml of ₹2,200+ → Discovery Set free",
    "Free 10 ml with a 50 ml",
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
        {mine ? (
          <p className="font-bold text-[#7d0f1f]">✦ This bottle: {mine.line}</p>
        ) : (
          <p className="font-bold text-[#7d0f1f]">✦ Choose 50 ml to unlock the Christmas offers</p>
        )}
        <ul className="mt-1.5 grid gap-0.5 text-[11.5px] text-[#1a1206]/75">
          {all.map((t) => (
            <li key={t}>• {t}</li>
          ))}
        </ul>
        <p className="mt-1.5 text-[11px] text-[#1a1206]/60">3 for ₹2,999 doesn’t combine with any other free gift. Otherwise each bottle counts towards one offer. Your bag applies the best price, and you can change it there.</p>
      </div>
    </div>
  );
}
