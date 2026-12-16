import ProductCard from "../editorial/ProductCard";
import { DriftWord } from "../editorial/home/Kinetic";
import SectionHeading from "./SectionHeading";
import type { CartItem } from "./CartDrawer";
import { ALL_PERFUMES, PerfumeProduct } from "../data/perfumes";

// four of the five on the New arrivals page (Calantha is in Best sellers, just above)
const NEW_IDS = ["rich", "purple-oud", "herrlich", "midnight"];

interface NewArrivalsProps {
  onSelectProduct?: (product: PerfumeProduct, size?: number) => void;
  cartItems?: CartItem[];
  onAddToCart?: (
    product: { id: string; name: string; num?: string; img: string },
    size: number,
    price: number,
  ) => void;
  onUpdateCartQuantity?: (
    productId: string,
    size: number,
    delta: number,
  ) => void;
  onOpenCart?: () => void;
  onNavigate?: (page: any, filterOptions?: any) => void;
}

export default function NewArrivals({
  onSelectProduct,
  onAddToCart,
  onOpenCart: _onOpenCart,
  onNavigate,
}: NewArrivalsProps) {
  return (
    <section className="bg-gradient-to-b from-[#f2f2f0] to-[#f2f2f0] py-16 sm:py-24 text-ink relative border-t border-black/5 overflow-clip">
      <DriftWord
        text="New arrivals — just in — New arrivals — just in —"
        className="top-4 sm:top-8"
      />{" "}
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {" "}
        <div className="flex items-end justify-between mb-12">
          {" "}
          <div>
            {" "}
            <span className="text-[10px] max-sm:text-[12px] font-bold uppercase tracking-[0.06em] text-[color:var(--accent)] block mb-1">
              {" "}
              HAUTE SELECTION
            </span>{" "}
            <SectionHeading
              title="NEW ARRIVALS"
              subtitle="Experience our latest luxury formulations and extraits."
            />{" "}
          </div>{" "}
          <button
            onClick={() => onNavigate?.("new-arrivals")}
            className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.06em] text-[color:var(--accent)] hover:text-black transition-colors cursor-pointer"
          >
            {" "}
            <span>Explore All</span> <span>→</span>{" "}
          </button>{" "}
        </div>{" "}
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
          {NEW_IDS.map((id, i) => {
            const perfume = ALL_PERFUMES.find((ap) => ap.id === id);
            if (!perfume) return null;
            return (
              <ProductCard
                key={perfume.id}
                product={perfume}
                index={i}
                onAddToCart={(item, size, price) =>
                  onAddToCart?.(item, size ?? perfume.sizes[perfume.sizes.length - 1], price ?? item.price)
                }
                onSelectProduct={(_, size) => onSelectProduct?.(perfume, size)}
              />
            );
          })}
        </div>{" "}
      </div>{" "}
    </section>
  );
}
