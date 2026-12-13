import { DISCOVERY_PRICE, freeMiniPick, offerNudge, type OfferLine, type OfferResult } from "../utils/offers";
import { ALL_PERFUMES } from "../data/perfumes";

/**
 * In the bag: the Christmas offer that's applied, and a nudge towards the
 * next one ("add one more and get all three for ₹2999").
 */
export default function OfferStrip({
  lines,
  offer,
  applied,
  onAdd,
}: {
  lines: OfferLine[];
  offer: OfferResult;
  applied: boolean;
  onAdd?: (item: any) => void;
}) {
  const nudge = offerNudge(lines);
  const mini = onAdd ? freeMiniPick(lines, ALL_PERFUMES) : null;
  if (!nudge && !mini && !(applied && offer.amount)) return null;
  return (
    <div
      className="rounded-xl px-3 py-2.5 text-[12px] leading-snug"
      style={{ background: "linear-gradient(135deg,#7d0f1f,#4f0a15)", color: "#fff", border: "1px solid rgba(217,180,90,.5)" }}
    >
      {applied && offer.amount > 0 && (
        <p className="font-semibold">
          🎄 {offer.parts.join(" + ")} applied: you save ₹{offer.amount.toLocaleString("en-IN")}
        </p>
      )}
      {nudge && (
        <p className={applied && offer.amount ? "mt-1 text-white/85" : ""}>
          {nudge.text}
          {nudge.addDiscovery && onAdd && (
            <button
              type="button"
              className="ml-2 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
              style={{ background: "#f5d68a", color: "#1a1206" }}
              onClick={() =>
                onAdd({
                  productId: "discovery-set",
                  name: "SENTIRE Discovery Set (6 × 6ML)",
                  price: DISCOVERY_PRICE,
                  size: 36,
                  quantity: 1,
                  image: "/discovery/studio/box-front.jpg",
                  img: "/discovery/studio/box-front.jpg",
                  variantTitle: "6 × 6ML Travel Sprays (36ML Total)",
                  autoGift: true,
                })
              }
            >
              {nudge.swap ? "Swap" : "Add free"}
            </button>
          )}
        </p>
      )}
      {mini && (
        <p className={nudge || (applied && offer.amount) ? "mt-1.5" : ""}>
          🎅 Your free 10 ml {mini.product.name} is waiting
          <button
            type="button"
            className="ml-2 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
            style={{ background: "#f5d68a", color: "#1a1206" }}
            onClick={() => {
              const img = mini.product.sizeImages?.[10]?.[0] ?? mini.product.img;
              onAdd?.({
                productId: mini.product.id,
                id: mini.product.id,
                name: mini.product.name,
                price: mini.price,
                size: 10,
                quantity: 1,
                image: img,
                img,
                autoGift: true,
              });
            }}
          >
            Add free
          </button>
        </p>
      )}
    </div>
  );
}
