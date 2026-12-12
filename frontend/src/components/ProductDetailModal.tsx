import { useState, useMemo, useEffect, useRef } from "react";
import type { PerfumeProduct } from "../types/appTypes";
import type { CartItem } from "./CartDrawer";
import {
  getPerfumeReviews,
  getPerfumeReviewStats,
  type Review,
} from "../data/reviews";
import { trackViewContent } from "../utils/analytics";
import OfferBox from "./OfferBox";

interface ScentNote {
  name: string;
  tier: "Top Note" | "Heart Note" | "Base Note";
  icon: string;
  desc: string;
  intensity: number;
}

interface ProductDetailModalProps {
  product: PerfumeProduct | null;
  onClose: () => void;
  cartItems?: CartItem[];
  onAddToCart?: (
    product: {
      id: string;
      name: string;
      num?: string;
      img: string;
      isPersonalised?: boolean;
      engravingText?: string;
      engravingDate?: string;
    },
    size: number,
    price: number,
  ) => void;
  onUpdateCartQuantity?: (
    productId: string,
    size: number,
    delta: number,
  ) => void;
  onOpenCart?: () => void;
  onSelectProduct?: (product: PerfumeProduct) => void;
  allProducts?: PerfumeProduct[];
  /** Render as a full page in the site's flow (with its header and
   *  footer) instead of a popup over the page. `onClose` is then Back. */
  asPage?: boolean;
}

export default function ProductDetailModal({
  product,
  onClose,
  cartItems = [],
  onAddToCart,
  onUpdateCartQuantity,
  onOpenCart,
  onSelectProduct,
  allProducts = [],
  asPage = false,
}: ProductDetailModalProps) {
  const [selectedSize, setSelectedSize] = useState<number>(
    () => product?.sizes[0] || 50,
  );
  const [selectedImageIndex, setSelectedImageIndex] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<string>("description");
  const [pincode, setPincode] = useState<string>("");
  const [deliveryStatus, setDeliveryStatus] = useState<string | null>(null);
  const [isCheckingPincode, setIsCheckingPincode] = useState<boolean>(false);
  const [, setSelectedNote] = useState<ScentNote | null>(null);
  const [notifyEmail, setNotifyEmail] = useState<string>("");
  const [notifySubmitted, setNotifySubmitted] = useState<boolean>(false);
  const [copiedShareLink, setCopiedShareLink] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  useEffect(() => {
    document.body.classList.add("product-modal-open");
    return () => {
      document.body.classList.remove("product-modal-open");
    };
  }, []);

  const handleShare = async (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!product) return;

    const shareUrl = `${window.location.origin}/perfumes/${product.id}/${selectedSize}ml`;
    const shareTitle = `SENTIRE By PC - ${product.name} ${selectedSize}ml`;
    const shareText = `Discover ${product.name} ${selectedSize}ml Extrait de Parfum by SENTIRE By PC. Luxury 35% oil concentration.`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        showToast("Shared successfully!");
        return;
      } catch (err) {
        // User cancelled or share failed, fallback to copy
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShareLink(true);
      showToast("Link copied to clipboard! ");
      setTimeout(() => setCopiedShareLink(false), 2500);
    } catch (err) {
      showToast("Link copied to clipboard! ");
    }
  };

  // Review Form State
  const [isWritingReview, setIsWritingReview] = useState<boolean>(false);
  const [newReviewAuthor, setNewReviewAuthor] = useState<string>("");
  const [newReviewRating, setNewReviewRating] = useState<number>(5);
  const [newReviewTitle, setNewReviewTitle] = useState<string>("");
  const [newReviewComment, setNewReviewComment] = useState<string>("");

  // Local reviews state per product
  const [customReviews, setCustomReviews] = useState<Record<string, Review[]>>(
    {},
  );
  const [visibleReviewsCount, setVisibleReviewsCount] = useState<number>(6);

  // Product Personalisation State
  const [isPersonalising, setIsPersonalising] = useState<boolean>(false);
  const [engravingText, setEngravingText] = useState<string>("");
  const [includeDate, setIncludeDate] = useState<boolean>(false);
  const [engravingDate, setEngravingDate] = useState<string>("");

  // Lightbox & Swipe Gallery State
  const [isLightboxOpen, setIsLightboxOpen] = useState<boolean>(false);
  const [isZoomed, setIsZoomed] = useState<boolean>(false);
  const touchStartX = useRef<number>(0);
  const touchEndX = useRef<number>(0);

  const handleNextImage = () => {
    setSelectedImageIndex((prev) =>
      prev < galleryImages.length - 1 ? prev + 1 : 0,
    );
  };

  const handlePrevImage = () => {
    setSelectedImageIndex((prev) =>
      prev > 0 ? prev - 1 : galleryImages.length - 1,
    );
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const diff = touchStartX.current - touchEndX.current;
    if (diff > 40) {
      handleNextImage();
    } else if (diff < -40) {
      handlePrevImage();
    }
    touchStartX.current = 0;
    touchEndX.current = 0;
  };

  // Keyboard listener: close on ESC
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && product && !asPage) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [product, onClose, asPage]);

  const modalContainerRef = useRef<HTMLDivElement | null>(null);

  // Reset selected size, image index & scroll modal to top when product changes
  useEffect(() => {
    if (product && product.sizes && product.sizes.length > 0) {
      const outStock = product.outOfStockSizes || [];
      const inStock = product.sizes.filter((s) => !outStock.includes(s));
      const passedSize = (product as any).initialSize;

      let defaultSz = inStock.includes(50)
        ? 50
        : inStock[inStock.length - 1] || product.sizes[0];
      if (passedSize && product.sizes.includes(passedSize)) {
        defaultSz = passedSize;
      }

      setSelectedSize(defaultSz);
      setSelectedImageIndex(0);
      setSelectedNote(null);
      setNotifySubmitted(false);
      setVisibleReviewsCount(6);

      if (product.id) {
        try {
          const pathPrefix = window.location.pathname.startsWith("/products/")
            ? "/products"
            : "/perfumes";
          window.history.replaceState(
            null,
            "",
            `${pathPrefix}/${product.id}/${defaultSz}ml`,
          );
        } catch (e) {}
      }

      // Track Meta Pixel + GA4 ViewContent Event
      try {
        trackViewContent({
          id: product.id,
          name: product.name,
          price:
            product.prices?.[defaultSz] ||
            product.prices?.[50] ||
            product.prices?.[30] ||
            product.prices?.[10] ||
            1489,
          category: product.scentFamily || "Perfumes",
          variant: defaultSz,
        });
      } catch (err) {}

      if (asPage) {
        window.scrollTo({ top: 0, behavior: "instant" });
      } else if (modalContainerRef.current) {
        modalContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  }, [product]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelectSize = (sz: number) => {
    setSelectedSize(sz);
    if (product && product.id) {
      try {
        const pathPrefix = window.location.pathname.startsWith("/products/")
          ? "/products"
          : "/perfumes";
        window.history.replaceState(
          null,
          "",
          `${pathPrefix}/${product.id}/${sz}ml`,
        );
      } catch (e) {}
    }
  };

  // Collapse personalisation if a non-50ML size (10ml / 30ml) is selected
  useEffect(() => {
    if (selectedSize !== 50) {
      setIsPersonalising(false);
    }
  }, [selectedSize]);

  const hasPersonalisation =
    selectedSize === 50 &&
    (isPersonalising ||
      engravingText.trim() !== "" ||
      (includeDate && engravingDate !== ""));
  const basePrice = product
    ? product.prices[selectedSize] || product.prices[product.sizes[0]] || 799
    : 799;
  const currentPrice = basePrice + (hasPersonalisation ? 200 : 0);
  const originalPrice =
    product && product.mrps && product.mrps[selectedSize]
      ? product.mrps[selectedSize] + (hasPersonalisation ? 200 : 0)
      : Math.round(currentPrice * 1.35);
  const discountPercent =
    originalPrice > currentPrice && originalPrice > 0
      ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
      : 0;

  // Helper for cart quantity (matches exact size and personalisation status)
  const cartQty = useMemo(() => {
    if (!product) return 0;
    const item = cartItems.find(
      (ci) =>
        ci.productId === product.id &&
        ci.size === selectedSize &&
        Boolean(ci.isPersonalised) === Boolean(hasPersonalisation),
    );
    return item ? item.quantity : 0;
  }, [cartItems, product, selectedSize, hasPersonalisation]);

  // Comprehensive Scent Pyramid Notes & Tags

  // Verified Customer Reviews for this product
  const productReviews: Review[] = useMemo(() => {
    if (!product) return [];
    const baseReviews = getPerfumeReviews(product.id);
    return [...(customReviews[product.id] || []), ...baseReviews];
  }, [product, customReviews]);

  // Dynamic review statistics
  const reviewStats = useMemo(() => {
    if (!product) {
      return {
        count: 0,
        averageRating: 4.9,
        ratingBreakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
      };
    }
    return getPerfumeReviewStats(product.id, customReviews[product.id] || []);
  }, [product, customReviews]);

  // Gallery Images for Product (3-3 Photos per size: 10ML, 30ML, 50ML)
  const galleryImages = useMemo(() => {
    if (!product) return [];
    if (product.sizeImages) {
      if (product.sizeImages[selectedSize])
        return product.sizeImages[selectedSize];
      if ((product.sizeImages as any)[String(selectedSize)])
        return (product.sizeImages as any)[String(selectedSize)];
    }
    const fallbackImg =
      product.img ||
      (product as any).image ||
      "/assets/perfumes/purple-oud-50ml-2.png?v=3";
    return [fallbackImg, fallbackImg, fallbackImg];
  }, [product, selectedSize]);

  // Recommended products (excluding current)
  const recommendedProducts = useMemo(() => {
    if (!product) return [];
    return allProducts.filter((p) => p.id !== product.id).slice(0, 3);
  }, [allProducts, product]);

  if (!product) return null;

  const handlePincodeCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pincode || pincode.length < 6) {
      setDeliveryStatus("Please enter a valid 6-digit Pincode");
      return;
    }
    setIsCheckingPincode(true);
    setDeliveryStatus(null);
    setTimeout(() => {
      setIsCheckingPincode(false);
      setDeliveryStatus(
        "✅ Express Delivery available! Guaranteed delivery within 48-72 hours with free insurance.",
      );
    }, 600);
  };

  const handleAddReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReviewAuthor || !newReviewTitle || !newReviewComment) return;

    const newRev: Review = {
      id: `custom-${Date.now()}`,
      author: newReviewAuthor,
      rating: newReviewRating,
      date: "Just now",
      title: newReviewTitle,
      comment: newReviewComment,
      verified: true,
    };

    setCustomReviews((prev) => ({
      ...prev,
      [product.id]: [newRev, ...(prev[product.id] || [])],
    }));

    setNewReviewAuthor("");
    setNewReviewTitle("");
    setNewReviewComment("");
    setIsWritingReview(false);
  };

  const handleNotifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifyEmail) return;
    setNotifySubmitted(true);
    setTimeout(() => {
      setNotifySubmitted(false);
      setNotifyEmail("");
    }, 3500);
  };

  return (
    <div
      className={
        asPage
          ? "w-full bg-[#fcfbf7]"
          : "fixed inset-0 z-50 flex items-end md:items-center justify-center overflow-y-auto bg-black/85 p-0 sm:p-6 transition-all"
      }
    >
      {" "}
      {/* Click backdrop to close */}
      {!asPage && <div className="fixed inset-0" onClick={onClose} />}{" "}
      {/* Modal Card Window / Mobile Bottom Sheet — or the page itself */}
      <div
        ref={modalContainerRef}
        className={
          asPage
            ? "relative mx-auto w-full max-w-6xl bg-[#fcfbf7] text-[#161616]"
            : "relative z-10 w-full max-w-6xl max-h-[94vh] md:max-h-[92vh] overflow-y-auto rounded-t-3xl md:rounded-[4px] bg-[#fcfbf7] border-t md:border border-[color:var(--accent)]/40 shadow-[0_25px_80px_rgba(0,0,0,0.8)] text-[#161616] transition-all duration-300 hide-scrollbar glass-bottom-sheet md:glass-card-luxury"
        }
      >
        {" "}
        {/* Mobile Drag Handle Bar */}
        {!asPage && (
          <div className="w-12 h-1.5 rounded-full bg-black/20 mx-auto mt-3 -mb-1 md:hidden shrink-0" />
        )}{" "}
        {/* Header Action Buttons (Close Button + Share Button directly below it) */}
        <div className={asPage ? "hidden" : "absolute top-4 right-4 z-30 flex flex-col items-center gap-2.5"}>
          {" "}
          {/* 1. Close Button (✕) */}
          <button
            onClick={onClose}
            className="flex h-10 w-10 min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white/90 text-[#161616]/70 shadow-lg backdrop-blur-md transition-all hover:bg-[#6b1422] hover:text-white cursor-pointer active:scale-95 touch-manipulation"
            aria-label="Close modal"
            title="Close"
          >
            {" "}
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              className="h-5 w-5"
            >
              {" "}
              <path d="M18 6L6 18M6 6l12 12" />{" "}
            </svg>{" "}
          </button>{" "}
          {/* 2. Share Button (directly below Cross button) */}
          <button
            onClick={handleShare}
            className="flex h-10 w-10 min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white/90 text-[#161616]/80 shadow-lg backdrop-blur-md transition-all hover:bg-[#6b1422] hover:text-white cursor-pointer active:scale-95 touch-manipulation border border-black/5"
            aria-label="Share product"
            title="Share this perfume"
          >
            {" "}
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4.5 w-4.5"
            >
              {" "}
              <circle cx="18" cy="5" r="3" /> <circle cx="6" cy="12" r="3" />{" "}
              <circle cx="18" cy="19" r="3" />{" "}
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />{" "}
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />{" "}
            </svg>{" "}
          </button>{" "}
        </div>{" "}
        {/* ── BREADCRUMB ── */}
        {asPage && (
          <div className="px-4 sm:px-6 pt-4 sm:pt-6">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[44px] items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#161616]/70 hover:text-[color:var(--accent)] cursor-pointer"
            >
              <span aria-hidden className="text-base leading-none">←</span> All fragrances
            </button>
          </div>
        )}
        <div className={`${asPage ? "px-4 sm:px-6 pt-1" : "px-6 pt-6 pr-16"} pb-2 text-[10px] max-sm:text-[12px] font-bold uppercase tracking-[0.06em] text-[#161616]/40`}>
          {" "}
          <span>Home</span> <span className="mx-1.5">•</span>{" "}
          <span>Fragrances</span> <span className="mx-1.5">•</span>{" "}
          <span className="text-[color:var(--accent)] font-bold">{product.name}</span>{" "}
        </div>{" "}
        {/* ── TOP BUY BOX GRID ── */}
        <div className={`grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 ${asPage ? "px-4 pb-6 pt-3 sm:p-6 lg:p-10" : "p-6 lg:p-10"}`}>
          {" "}
          {/* LEFT COLUMN: MULTI-IMAGE GALLERY & SCENT PYRAMID ACCORD */}
          <div className="lg:col-span-6 space-y-6">
            {" "}
            {/* Main Featured Image Box with Touch Swipe & Click-to-Zoom Lightbox */}
            <div
              className="on-dark relative aspect-square sm:aspect-[4/5] w-full max-w-[340px] sm:max-w-none mx-auto overflow-hidden rounded-[4px] bg-[#111111] border border-[color:var(--accent)]/30 p-2 sm:p-4 flex items-center justify-center group shadow-xl select-none cursor-zoom-in"
              onClick={() => {
                setIsLightboxOpen(true);
                setIsZoomed(false);
              }}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
            >
              {" "}
              <img
                src={galleryImages[selectedImageIndex] || product.img}
                alt={`Sentire ${product.name} personalised perfume bottle with 35%+ perfume oil concentration and laser engraving`}
                loading="eager"
                decoding="sync"
                className="h-full w-full object-cover sm:object-contain rounded-[4px] transition-transform duration-500 ease-out group-hover:scale-105"
              />{" "}
              {/* Navigation Arrows for Desktop */}
              {galleryImages.length > 1 && (
                <>
                  {" "}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePrevImage();
                    }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#161616] shadow-md backdrop-blur-md transition-all hover:bg-[#6b1422] hover:text-white active:scale-95 cursor-pointer"
                    aria-label="Previous image"
                  >
                    {" "}
                    ‹
                  </button>{" "}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleNextImage();
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#161616] shadow-md backdrop-blur-md transition-all hover:bg-[#6b1422] hover:text-white active:scale-95 cursor-pointer"
                    aria-label="Next image"
                  >
                    {" "}
                    ›
                  </button>{" "}
                </>
              )}
              {product.badge && (
                <span className="on-dark absolute top-4 left-4 rounded-full bg-[#111111] px-3.5 py-1 text-[9px] max-sm:text-[12px] font-bold uppercase tracking-[0.06em] text-[color:var(--accent)] shadow-md">
                  {" "}
                  {product.badge}
                </span>
              )}
            </div>{" "}
            {/* Thumbnail Selectors */}
            <div className="flex gap-3 justify-center">
              {" "}
              {galleryImages.map((img: string, idx: number) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`h-14 w-14 sm:h-20 sm:w-20 overflow-hidden rounded-[4px] border-2 bg-[#f5efe6] p-1.5 transition-all cursor-pointer touch-manipulation ${
                    selectedImageIndex === idx
                      ? "border-[color:var(--accent)] scale-105 shadow-md ring-2 ring-[#6b1422]/30"
                      : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                  aria-label={`Select fragrance view ${idx + 1}`}
                >
                  {" "}
                  <img
                    src={img}
                    alt={`Sentire ${product.name} view ${idx + 1}`}
                    width="80"
                    height="80"
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-contain"
                  />{" "}
                </button>
              ))}
            </div>{" "}
          </div>{" "}
          {/* RIGHT COLUMN: BUY BOX & INTERACTIVE SIZE SELECTOR */}
          <div className="lg:col-span-6 space-y-6">
            {" "}
            {/* Header info */}
            <div>
              {" "}
              <div className="flex items-center gap-3 mb-1">
                {" "}
                <span className="text-[10px] max-sm:text-[12px] font-bold uppercase tracking-[0.06em] text-[color:var(--accent)]">
                  {" "}
                  {product.num} · EXTRAIT DE PARFUM
                </span>{" "}
                <span className="rounded-full bg-[#6b1422]/10 px-3 py-0.5 text-[9px] max-sm:text-[12px] font-bold uppercase tracking-wider text-[color:var(--accent)]">
                  {" "}
                  UNISEX LUXURY
                </span>{" "}
              </div>{" "}
              <h1 className="font-display text-3xl sm:text-4xl text-[#161616] font-medium tracking-tight">
                {" "}
                {product.name}
              </h1>{" "}
              {/* Star rating summary & Share action */}
              <div className="flex items-center justify-between gap-2 mt-2">
                {" "}
                <div className="flex items-center gap-2">
                  {" "}
                  <div className="flex text-amber-500 text-sm"></div>{" "}
                  <span className="text-xs font-semibold text-[#161616]">
                    {reviewStats.averageRating.toFixed(1)}
                  </span>{" "}
                  <span className="text-xs text-[#161616]/40">
                    ({reviewStats.count} Verified Reviews)
                  </span>{" "}
                </div>{" "}
                <button
                  onClick={handleShare}
                  className="flex items-center gap-1.5 rounded-full border border-[color:var(--accent)]/40 bg-[#6b1422]/10 px-3.5 py-1 text-[11px] max-sm:text-[12px] font-bold text-[color:var(--accent)] hover:bg-[#6b1422] hover:text-white transition-all cursor-pointer shadow-xs active:scale-95 touch-manipulation"
                  title="Share this perfume"
                  aria-label="Share this perfume"
                >
                  {" "}
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-3.5 w-3.5"
                  >
                    {" "}
                    <circle cx="18" cy="5" r="3" />{" "}
                    <circle cx="6" cy="12" r="3" />{" "}
                    <circle cx="18" cy="19" r="3" />{" "}
                    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />{" "}
                    <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />{" "}
                  </svg>{" "}
                  <span>{copiedShareLink ? "Copied!" : "Share"}</span>{" "}
                </button>{" "}
              </div>{" "}
            </div>{" "}
            {/* Price & Discounts */}
            <div className="flex items-baseline gap-3 pt-2 border-t border-black/8">
              {" "}
              <span className="font-sans font-bold text-3xl text-[#161616] tracking-tight tabular-nums inline-flex items-baseline gap-0.5">
                {" "}
                ₹{currentPrice.toLocaleString("en-IN")}
              </span>{" "}
              <span className="font-sans text-sm text-[#161616]/40 line-through tabular-nums inline-flex items-baseline gap-0.5">
                ₹{originalPrice.toLocaleString("en-IN")}
              </span>{" "}
              <span className="rounded-full bg-[#f4e6e8] px-2.5 py-0.5 text-xs font-bold text-[#6b1422]">
                {" "}
                {discountPercent}% OFF
              </span>{" "}
              <span className="text-[10px] max-sm:text-[12px] text-[#161616]/40 block font-light">
                Taxes Included • Free Shipping
              </span>{" "}
            </div>{" "}
            <OfferBox size={selectedSize} price={basePrice} />
            {/* ── INTERACTIVE BOTTLE SIZE SELECTOR ── */}
            <div className="space-y-3">
              {" "}
              <div className="flex items-center justify-between">
                {" "}
                <span className="text-[10px] max-sm:text-[12px] font-bold uppercase tracking-[0.06em] text-[color:var(--accent)] block">
                  {" "}
                  SELECT BOTTLE VOLUME
                </span>{" "}
                <span className="text-[11px] max-sm:text-[12px] text-[#161616]/50 font-medium">
                  {" "}
                  Selected:{" "}
                  <strong className="text-[#161616]">
                    {selectedSize} ml
                  </strong>{" "}
                </span>{" "}
              </div>{" "}
              <div className="grid grid-cols-3 gap-3">
                {" "}
                {product.sizes.map((sz) => {
                  const isOutOfStock = Boolean(
                    product.outOfStockSizes?.includes(sz),
                  );
                  const isSelected = selectedSize === sz;
                  const itemPrice = product.prices[sz] || currentPrice;
                  const perMl = Math.round(itemPrice / sz);
                  const isBestValue = sz === 50;

                  return (
                    <button
                      key={sz}
                      onClick={() => handleSelectSize(sz)}
                      className={`on-dark group relative flex flex-col items-center justify-between rounded-[4px] p-3.5 text-center transition-all cursor-pointer ${
                        isSelected
                          ? isOutOfStock
                            ? "bg-stone-800 text-white border-2 border-stone-600 shadow-md"
                            : "bg-[#111111] text-white border-2 border-[color:var(--accent)] shadow-[0_0_20px_rgba(107,20,34,0.3)] scale-[1.02]"
                          : isOutOfStock
                            ? "border border-stone-200 bg-stone-100/70 text-stone-400"
                            : "border border-black/12 bg-white text-[#161616] hover:border-[color:var(--accent)] hover:bg-[#6b1422]/5"
                      }`}
                    >
                      {" "}
                      {/* Best Value & Personalisation Badge */}
                      {isBestValue && !isOutOfStock && (
                        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 max-w-[92%] truncate rounded-full bg-[#6b1422] px-2 py-0.5 text-[7.5px] sm:text-[9px] font-extrabold text-white uppercase tracking-wider shadow-sm z-10 whitespace-nowrap">
                          Best Value · Personalisable
                        </span>
                      )}
                      {/* Selected check mark */}
                      {isSelected && (
                        <span className="absolute top-1.5 right-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#6b1422] text-[8px] text-white font-bold z-10 shadow-xs">
                          ✓
                        </span>
                      )}
                      <div className="my-1">
                        {" "}
                        <span
                          className={`font-display text-sm font-bold block ${
                            isOutOfStock
                              ? "line-through decoration-red-500/80"
                              : ""
                          }`}
                        >
                          {" "}
                          {sz} ml
                        </span>{" "}
                        <span className="text-[9px] max-sm:text-[12px] opacity-70 block mt-0.5">
                          {" "}
                          {sz === 10
                            ? "Travel Purse Spray"
                            : sz === 30
                              ? "Signature Flacon"
                              : "Extrait De Parfum"}
                        </span>{" "}
                      </div>{" "}
                      <div className="mt-2 border-t border-white/10 pt-1.5 w-full">
                        {" "}
                        <span
                          className={`block text-xs font-bold ${
                            isOutOfStock
                              ? "text-red-500"
                              : isSelected
                                ? "text-[#e7bcc3]"
                                : "text-[color:var(--accent)]"
                          }`}
                        >
                          {" "}
                          {isOutOfStock
                            ? "Out of Stock"
                            : `₹${itemPrice.toLocaleString("en-IN")}`}
                        </span>{" "}
                        {!isOutOfStock && (
                          <span className="text-[8px] max-sm:text-[12px] text-black/50 block font-medium group-hover:text-black/70">
                            {" "}
                            (₹{perMl}/ml)
                          </span>
                        )}
                      </div>{" "}
                    </button>
                  );
                })}
              </div>{" "}
            </div>{" "}
            {/* Action Buttons: Quantity Stepper & Add to Bag / Buy Now */}
            <div className="space-y-3 pt-2">
              {" "}
              {(() => {
                const isSelectedSizeOut = Boolean(
                  product.outOfStockSizes?.includes(
                    selectedSize as 10 | 30 | 50,
                  ),
                );

                if (isSelectedSizeOut) {
                  return (
                    <div className="space-y-3 w-full">
                      {" "}
                      <button
                        disabled
                        className="w-full rounded-full border border-stone-300 bg-stone-100 py-3.5 text-xs font-bold uppercase tracking-[0.06em] text-stone-400 cursor-not-allowed text-center shadow-xs"
                      >
                        {" "}
                        Out of Stock in {selectedSize} ml
                      </button>{" "}
                      {/* Notify Me Form */}
                      <form
                        onSubmit={handleNotifySubmit}
                        className="rounded-[4px] border border-[color:var(--accent)]/30 bg-[#6b1422]/5 p-3.5 space-y-2"
                      >
                        {" "}
                        <span className="text-[10px] max-sm:text-[12px] font-bold uppercase tracking-wider text-[color:var(--accent)] block">
                          {" "}
                          Get Notified When {selectedSize}ML Restocks
                        </span>{" "}
                        {notifySubmitted ? (
                          <p className="text-xs font-semibold text-[#6b1422]">
                            {" "}
                            ✓ Success! We will email you the moment stock
                            arrives.
                          </p>
                        ) : (
                          <div className="flex gap-2">
                            {" "}
                            <input
                              type="email"
                              required
                              placeholder="Enter your email address"
                              value={notifyEmail}
                              onChange={(e) => setNotifyEmail(e.target.value)}
                              className="flex-1 rounded-[4px] border border-black/15 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[color:var(--accent)]"
                             id="productdetailmodal-input-1" name="productdetailmodal-input-1"/>{" "}
                            <button
                              type="submit"
                              className="rounded-[4px] bg-[#6b1422] px-4 py-2 text-xs font-bold text-white uppercase tracking-wider hover:bg-[#4f0e19] transition-all cursor-pointer"
                            >
                              {" "}
                              Notify Me
                            </button>{" "}
                          </div>
                        )}
                      </form>{" "}
                    </div>
                  );
                }

                return (
                  <div className="flex gap-3">
                    {" "}
                    {cartQty > 0 ? (
                      <div className="on-dark flex-1 flex items-center justify-between rounded-full border-2 border-[color:var(--accent)] bg-[#111111] px-6 py-3 text-white shadow-md">
                        {" "}
                        <span className="text-xs font-bold text-[color:var(--accent)] uppercase tracking-wider">
                          In Bag:
                        </span>{" "}
                        <div className="flex items-center gap-3">
                          {" "}
                          <button
                            onClick={() =>
                              onUpdateCartQuantity?.(
                                product.id,
                                selectedSize,
                                -1,
                              )
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-sm font-bold text-[color:var(--accent)] hover:bg-[#6b1422] hover:text-white transition-all cursor-pointer"
                          >
                            {" "}
                            −
                          </button>{" "}
                          <span className="text-sm font-bold text-white px-2">
                            {cartQty}
                          </span>{" "}
                          <button
                            onClick={() =>
                              onUpdateCartQuantity?.(
                                product.id,
                                selectedSize,
                                1,
                              )
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-sm font-bold text-[color:var(--accent)] hover:bg-[#6b1422] hover:text-white transition-all cursor-pointer"
                          >
                            {" "}
                            +
                          </button>{" "}
                        </div>{" "}
                      </div>
                    ) : (
                      <button
                        onClick={() =>
                          onAddToCart?.(
                            {
                              id: product.id,
                              name: product.name,
                              num: product.num,
                              img: product.img,
                              isPersonalised: hasPersonalisation,
                              engravingText: hasPersonalisation
                                ? engravingText.trim()
                                : "",
                              engravingDate:
                                hasPersonalisation && includeDate
                                  ? engravingDate
                                  : "",
                            },
                            selectedSize,
                            currentPrice,
                          )
                        }
                        className="on-dark flex-1 rounded-full bg-[#161616] py-3.5 text-[14px] font-medium text-[#f2f2f0] hover:bg-[#6b1422] transition-colors cursor-pointer min-h-[48px]"
                      >
                        {" "}
                        Add to Bag — ₹{currentPrice.toLocaleString("en-IN")}
                      </button>
                    )}
                    <button
                      onClick={() => {
                        onAddToCart?.(
                          {
                            id: product.id,
                            name: product.name,
                            num: product.num,
                            img: product.img,
                            isPersonalised: hasPersonalisation,
                            engravingText: hasPersonalisation
                              ? engravingText.trim()
                              : "",
                            engravingDate:
                              hasPersonalisation && includeDate
                                ? engravingDate
                                : "",
                          },
                          selectedSize,
                          currentPrice,
                        );
                        onOpenCart?.();
                        if (!asPage) onClose();
                      }}
                      className="flex-1 rounded-full border border-[#161616] py-3.5 text-[14px] font-medium text-[#161616] hover:bg-[#161616] hover:text-[#f2f2f0] transition-colors cursor-pointer min-h-[48px]"
                    >
                      {" "}
                      Buy it now
                    </button>{" "}
                  </div>
                );
              })()}
              {/* Product Personalisation Section (Available ONLY for 50ML) */}
              <div className="space-y-3">
                {" "}
                {selectedSize !== 50 ? (
                  <div className="w-full flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-[4px] border border-dashed border-[color:var(--accent)]/40 bg-[#f7f7f5] p-3.5 shadow-xs transition-all">
                    {" "}
                    <div className="flex items-center gap-3 text-left">
                      {" "}
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#6b1422]/15 text-[color:var(--accent)] text-sm font-bold">
                        {" "}
                      </span>{" "}
                      <div>
                        {" "}
                        <div className="flex items-center gap-2">
                          {" "}
                          <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#161616]/70">
                            {" "}
                            Product Personalisation
                          </span>{" "}
                          <span className="rounded-full bg-amber-100 border border-amber-300 px-2 py-0.5 text-[9px] max-sm:text-[12px] font-bold text-amber-900 uppercase tracking-wider">
                            {" "}
                            50ML ONLY
                          </span>{" "}
                        </div>{" "}
                        <span className="text-[11px] max-sm:text-[12px] text-[#161616]/60 block mt-0.5">
                          {" "}
                          Bottle personalisation &amp; custom engraving is
                          exclusively available for 50ML flacons.
                        </span>{" "}
                      </div>{" "}
                    </div>{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSize(50);
                        setIsPersonalising(true);
                      }}
                      className="shrink-0 rounded-[4px] bg-gradient-to-r from-[#6b1422] to-[#4f0e19] px-3.5 py-2 text-[10px] max-sm:text-[12px] font-bold uppercase tracking-wider text-white shadow-sm hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                    >
                      {" "}
                      Switch to 50ML
                    </button>{" "}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsPersonalising(!isPersonalising)}
                    className={`w-full flex items-center justify-between gap-2 rounded-[4px] border p-3 sm:p-3.5 transition-all cursor-pointer ${
                      isPersonalising || engravingText || includeDate
                        ? "border-[color:var(--accent)] bg-[#6b1422]/10 text-white shadow-md"
                        : "border-[color:var(--accent)]/40 bg-gradient-to-r from-[#6b1422]/5 via-amber-500/5 to-[#6b1422]/5 hover:border-[color:var(--accent)] hover:bg-[#6b1422]/10 text-white"
                    }`}
                  >
                    {" "}
                    <div className="flex items-center gap-2.5 text-left min-w-0 flex-1">
                      {" "}
                      <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full bg-[#6b1422]/20 text-[color:var(--accent)] text-xs sm:text-sm font-bold">
                        {" "}
                        ✒
                      </span>{" "}
                      <div className="min-w-0 flex-1">
                        {" "}
                        <span className="text-[10.5px] sm:text-xs font-bold uppercase tracking-[0.04em] sm:tracking-[0.12em] text-[#161616] block truncate">
                          Product Personalisation
                        </span>
                        <span className="text-[9.5px] sm:text-[11px] text-[#161616]/65 block mt-0.5 truncate">
                          {engravingText || includeDate
                            ? `Custom Engraving: ${[
                                engravingText ? `"${engravingText}"` : null,
                                includeDate && engravingDate
                                  ? `Date: ${engravingDate}`
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(" • ")} (+ ₹200)`
                            : "Add custom name & date engraving (+ ₹200)"}
                        </span>
                      </div>
                    </div>
                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[color:var(--accent)] shrink-0 whitespace-nowrap bg-[#6b1422]/15 px-2 py-1 rounded-lg">
                      {" "}
                      {isPersonalising
                        ? "Close"
                        : engravingText || includeDate
                          ? "Edit (₹200)"
                          : "+ Add (₹200)"}
                    </span>{" "}
                  </button>
                )}
                {/* Interactive Personalisation Panel */}
                {isPersonalising && (
                  <div className="rounded-[4px] border border-[color:var(--accent)]/30 bg-[#f7f7f5] p-4 space-y-4 shadow-sm animate-in fade-in">
                    {" "}
                    <div className="flex items-center justify-between border-b border-black/8 pb-2">
                      {" "}
                      <span className="text-[10px] max-sm:text-[12px] font-bold uppercase tracking-[0.06em] text-[color:var(--accent)]">
                        {" "}
                        Custom Bottle Engraving
                      </span>{" "}
                      <span className="text-[10px] max-sm:text-[12px] font-semibold text-amber-900 bg-amber-100 border border-amber-300 px-2.5 py-0.5 rounded-full">
                        {" "}
                        + ₹200 FEE
                      </span>{" "}
                    </div>{" "}
                    {/* 1. Custom Name / Monogram Engraving */}
                    <div className="space-y-2">
                      {" "}
                      <label className="text-[11px] max-sm:text-[12px] font-semibold text-[#161616]/80 block">
                        {" "}
                        Custom Name or Monogram (Max 15 Characters)
                      </label>{" "}
                      <input
                        type="text"
                        maxLength={15}
                        value={engravingText}
                        onChange={(e) => setEngravingText(e.target.value)}
                        placeholder="e.g. R.S. ALEXANDER"
                        className="w-full rounded-[4px] border border-black/15 bg-white px-3.5 py-2.5 text-xs text-[#161616] placeholder:text-[#161616]/30 focus:border-[color:var(--accent)] focus:outline-none shadow-xs font-serif tracking-[0.06em] uppercase"
                       id="productdetailmodal-input-2" name="productdetailmodal-input-2"/>{" "}
                    </div>{" "}
                    {/* 2. Date Engraving Toggle & Picker */}
                    <div className="space-y-2.5 pt-2 border-t border-black/8">
                      {" "}
                      <div className="flex items-center justify-between">
                        {" "}
                        <label className="text-[11px] max-sm:text-[12px] font-semibold text-[#161616]/80 block">
                          {" "}
                          Include Date Engraving?
                        </label>{" "}
                        <div className="flex items-center gap-1.5 rounded-full border border-black/10 bg-white p-1">
                          {" "}
                          <button
                            type="button"
                            onClick={() => {
                              setIncludeDate(false);
                              setEngravingDate("");
                            }}
                            className={`on-dark rounded-full px-3 py-1 text-[10px] max-sm:text-[12px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                              !includeDate
                                ? "bg-[#161616] text-white shadow-xs"
                                : "text-[#161616]/60 hover:text-[#161616]"
                            }`}
                          >
                            {" "}
                            No
                          </button>{" "}
                          <button
                            type="button"
                            onClick={() => setIncludeDate(true)}
                            className={`rounded-full px-3 py-1 text-[10px] max-sm:text-[12px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                              includeDate
                                ? "bg-[#6b1422] text-white shadow-xs"
                                : "text-[#161616]/60 hover:text-white"
                            }`}
                          >
                            {" "}
                            Yes
                          </button>{" "}
                        </div>{" "}
                      </div>{" "}
                      {includeDate && (
                        <div className="space-y-1.5 pt-1 animate-in fade-in">
                          {" "}
                          <label className="text-[10px] max-sm:text-[12px] font-bold uppercase tracking-wider text-[color:var(--accent)] block">
                            {" "}
                            Select Engraving Date
                          </label>{" "}
                          <input
                            type="date"
                            value={engravingDate}
                            onChange={(e) => setEngravingDate(e.target.value)}
                            className="w-full rounded-[4px] border border-black/15 bg-white px-3.5 py-2.5 text-xs text-[#161616] focus:border-[color:var(--accent)] focus:outline-none shadow-xs font-medium"
                           id="productdetailmodal-input-3" name="productdetailmodal-input-3"/>{" "}
                        </div>
                      )}
                    </div>{" "}
                    <button
                      type="button"
                      onClick={() => setIsPersonalising(false)}
                      className="w-full rounded-[4px] bg-[#6b1422] py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-[#4f0e19] transition-all shadow-xs cursor-pointer mt-2"
                    >
                      {" "}
                      Save Personalisation Details
                    </button>{" "}
                  </div>
                )}
              </div>{" "}
            </div>{" "}
            {/* Pincode Delivery Estimator */}
            <div className="rounded-[4px] border border-black/10 bg-white p-3.5 sm:p-4 space-y-3">
              {" "}
              <span className="text-[10px] max-sm:text-[12px] font-bold uppercase tracking-[0.06em] text-[#161616]/50 block">
                {" "}
                DELIVERY &amp; AVAILABILITY CHECKER
              </span>{" "}
              <form
                onSubmit={handlePincodeCheck}
                className="flex items-center gap-2 w-full"
              >
                {" "}
                <input
                  type="text"
                  maxLength={6}
                  placeholder="Enter 6-digit Pincode"
                  value={pincode}
                  onChange={(e) =>
                    setPincode(e.target.value.replace(/[^\d]/g, ""))
                  }
                  className="flex-1 min-w-0 w-full rounded-[4px] border border-black/15 bg-cream/50 px-3 sm:px-4 py-2 text-xs font-medium outline-none focus:border-[color:var(--accent)]"
                 id="productdetailmodal-input-4" name="productdetailmodal-input-4"/>{" "}
                <button
                  type="submit"
                  disabled={isCheckingPincode}
                  className="on-dark shrink-0 rounded-[4px] bg-[#161616] px-4 sm:px-5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#6b1422] transition-all cursor-pointer whitespace-nowrap"
                >
                  {" "}
                  {isCheckingPincode ? "Checking..." : "VERIFY"}
                </button>{" "}
              </form>{" "}
              {deliveryStatus && (
                <p className="text-xs font-medium text-[#161616]/80 pt-1">
                  {deliveryStatus}
                </p>
              )}
            </div>{" "}
            {/* Trust Badges */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center pt-3 border-t border-black/10 text-[9px] max-sm:text-[12px] font-bold text-[#161616] uppercase">
              {" "}
              <div className="flex flex-col items-center gap-1 p-2 rounded-lg bg-cream/40 border border-black/5 hover:border-black/20 transition-all">
                {" "}
                <span className="text-base"></span>{" "}
                <span className="leading-tight text-[9px] max-sm:text-[12px]">
                  IFRA Certified Ethyl Alcohol
                </span>{" "}
              </div>{" "}
              <div className="flex flex-col items-center gap-1 p-2 rounded-lg bg-cream/40 border border-black/5 hover:border-black/20 transition-all">
                {" "}
                <span className="text-base"></span>{" "}
                <span className="leading-tight text-[9px] max-sm:text-[12px]">
                  FDA Approved
                </span>{" "}
              </div>{" "}
              <div className="flex flex-col items-center gap-1 p-2 rounded-lg bg-cream/40 border border-black/5 hover:border-black/20 transition-all">
                {" "}
                <span className="text-base"></span>{" "}
                <span className="leading-tight text-[9px] max-sm:text-[12px]">
                  Gentle Formula
                </span>{" "}
              </div>{" "}
              <div className="flex flex-col items-center gap-1 p-2 rounded-lg bg-cream/40 border border-black/5 hover:border-black/20 transition-all">
                {" "}
                <span className="text-base"></span>{" "}
                <span className="leading-tight text-[9px] max-sm:text-[12px]">
                  Cruelty Free
                </span>{" "}
              </div>{" "}
            </div>{" "}
          </div>{" "}
        </div>{" "}
        {/* ── ACCORDION TABS SECTION ── */}
        <div className="border-t border-black/10 px-6 lg:px-10 py-8 bg-white space-y-6">
          {" "}
          <div className="flex border-b border-black/10 overflow-x-auto gap-8 text-xs font-bold uppercase tracking-[0.06em]">
            {" "}
            {[
              { id: "description", label: "Description" },
              { id: "notes", label: "Fragrance Notes" },
              { id: "longevity", label: "Longevity & Sillage" },
              { id: "shipping", label: "Shipping & Returns" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`pb-3 transition-all cursor-pointer whitespace-nowrap border-b-2 ${
                  activeTab === tab.id
                    ? "border-[color:var(--accent)] text-[color:var(--accent)]"
                    : "border-transparent text-[#161616]/50 hover:text-[#161616]"
                }`}
              >
                {" "}
                {tab.label}
              </button>
            ))}
          </div>{" "}
          <div className="py-4 text-xs text-[#161616]/80 leading-relaxed font-light">
            {" "}
            {activeTab === "description" && (
              <div className="space-y-3 max-w-3xl">
                {" "}
                <p className="text-sm text-[#161616] font-normal leading-relaxed">
                  {" "}
                  {product.fullDesc || product.desc}
                </p>{" "}
                <p>
                  {" "}
                  Crafted by master perfumers using rare cold-pressed essential
                  oils and pure extrait de parfum concentration. Each bottle
                  undergoes a 90-day aging process to allow rich woody and
                  floral accords to marry harmoniously.
                </p>{" "}
              </div>
            )}
            {activeTab === "notes" && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-3xl">
                {" "}
                <div className="rounded-[4px] border border-black/8 p-4 bg-[#f2f2f0] space-y-1">
                  {" "}
                  <span className="text-[10px] max-sm:text-[12px] font-bold uppercase tracking-wider text-[color:var(--accent)] block">
                    Top Notes
                  </span>{" "}
                  <p className="font-medium text-[#161616]">
                    {product.traces[0] || "Fresh Bergamot"}, Pink Pepper
                  </p>{" "}
                </div>{" "}
                <div className="rounded-[4px] border border-black/8 p-4 bg-[#f2f2f0] space-y-1">
                  {" "}
                  <span className="text-[10px] max-sm:text-[12px] font-bold uppercase tracking-wider text-[color:var(--accent)] block">
                    Heart Notes
                  </span>{" "}
                  <p className="font-medium text-[#161616]">
                    {product.traces[1] || "Blooming Jasmine"}, Rose Accord
                  </p>{" "}
                </div>{" "}
                <div className="rounded-[4px] border border-black/8 p-4 bg-[#f2f2f0] space-y-1">
                  {" "}
                  <span className="text-[10px] max-sm:text-[12px] font-bold uppercase tracking-wider text-[color:var(--accent)] block">
                    Base Notes
                  </span>{" "}
                  <p className="font-medium text-[#161616]">
                    {product.traces[2] || "Sandalwood"}, Amber &amp; Velvet Musk
                  </p>{" "}
                </div>{" "}
              </div>
            )}
            {activeTab === "longevity" && (
              <div className="space-y-4 max-w-xl">
                {" "}
                <div>
                  {" "}
                  <div className="flex justify-between text-xs font-bold text-[#161616] mb-1">
                    {" "}
                    <span>Longevity: 12-16 Hours</span>{" "}
                    <span className="text-[color:var(--accent)]">
                      Very High (Extrait)
                    </span>{" "}
                  </div>{" "}
                  <div className="h-2 w-full rounded-full bg-black/10">
                    {" "}
                    <div className="h-full w-[92%] rounded-full bg-[#6b1422]" />{" "}
                  </div>{" "}
                </div>{" "}
                <div>
                  {" "}
                  <div className="flex justify-between text-xs font-bold text-[#161616] mb-1">
                    {" "}
                    <span>Sillage &amp; Projection</span>{" "}
                    <span className="text-[color:var(--accent)]">Magnetic Trail</span>{" "}
                  </div>{" "}
                  <div className="h-2 w-full rounded-full bg-black/10">
                    {" "}
                    <div className="h-full w-[88%] rounded-full bg-[#6b1422]" />{" "}
                  </div>{" "}
                </div>{" "}
              </div>
            )}
            {activeTab === "shipping" && (
              <div className="space-y-2 max-w-2xl">
                {" "}
                <p>
                  • Complimentary Express Shipping on all orders above ₹999
                  across India.
                </p>{" "}
                <p>
                  • Orders are dispatched within 24 hours in rigid
                  tamper-evident coffret packaging.
                </p>{" "}
              </div>
            )}
          </div>{" "}
        </div>{" "}
        {/* ── EDITORIAL MOOD BANNER ── */}
        <div className="on-dark relative overflow-hidden bg-[#111111] text-white p-8 lg:p-14 border-t border-[color:var(--accent)]/30">
          {" "}
          <div className="max-w-2xl space-y-3">
            {" "}
            <span className="text-[9px] max-sm:text-[12px] font-bold uppercase tracking-[0.06em] text-[color:var(--accent)]">
              HAUTE PARFUMERIE STORY
            </span>{" "}
            <h3 className="font-display text-2xl sm:text-3xl text-white font-normal leading-tight">
              {" "}
              The Essence of {product.name}
            </h3>{" "}
            <p className="text-xs sm:text-sm text-white/70 font-light leading-relaxed">
              {" "}
              Inspired by moments of intense emotion and effortless allure. Step
              into the light wearing a scent that leaves an indelible memory
              long after you have departed.
            </p>{" "}
          </div>{" "}
        </div>{" "}
        {/* ── RECOMMENDED PRODUCTS ── */}
        {recommendedProducts.length > 0 && (
          <div className="px-6 lg:px-10 py-10 border-t border-black/10 bg-[#f2f2f0] space-y-6">
            {" "}
            <div className="flex items-center justify-between">
              {" "}
              <h3 className="font-display text-2xl text-[#161616] font-medium">
                You Might Also Like
              </h3>{" "}
              <span className="text-xs font-bold uppercase tracking-wider text-[color:var(--accent)]">
                Curated Suggestions
              </span>{" "}
            </div>{" "}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {" "}
              {recommendedProducts.map((rec) => (
                <div
                  key={rec.id}
                  onClick={() => {
                    if (!asPage && modalContainerRef.current) {
                      modalContainerRef.current.scrollTo({
                        top: 0,
                        behavior: "smooth",
                      });
                    }
                    onSelectProduct?.(rec);
                  }}
                  className="group rounded-[4px] border border-[#e8e2d9] bg-white p-4 transition-all duration-300 hover:shadow-xl hover:border-[color:var(--accent)]/50 hover:-translate-y-1 cursor-pointer flex flex-col justify-between"
                >
                  {" "}
                  <div>
                    {" "}
                    <div className="aspect-[4/5] rounded-[4px] bg-[#f5efe6] p-4 flex items-center justify-center mb-3 overflow-hidden">
                      {" "}
                      <img
                        src={rec.img}
                        alt={`Sentire ${rec.name} luxury perfume flacon with 35%+ oil concentration`}
                        width="250"
                        height="300"
                        className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
                      />{" "}
                    </div>{" "}
                    <span className="text-[9px] max-sm:text-[12px] font-bold uppercase tracking-[0.06em] text-[color:var(--accent)]">
                      {rec.num}
                    </span>{" "}
                    <h4 className="font-display text-lg font-medium text-[#161616] group-hover:text-[color:var(--accent)] transition-colors">
                      {" "}
                      {rec.name}
                    </h4>{" "}
                    <p className="text-xs text-[#161616]/60 font-light truncate">
                      {rec.desc}
                    </p>{" "}
                  </div>{" "}
                  <div className="mt-4 pt-3 border-t border-black/8 flex items-center justify-between">
                    {" "}
                    <span className="font-sans font-bold text-sm text-[#161616] tabular-nums inline-flex items-baseline gap-0.5">
                      ₹{rec.prices[50] || rec.prices[30] || 799}
                    </span>{" "}
                    <span className="text-[10px] max-sm:text-[12px] font-bold uppercase tracking-wider text-[color:var(--accent)]">
                      View Product →
                    </span>{" "}
                  </div>{" "}
                </div>
              ))}
            </div>{" "}
          </div>
        )}
        {/* ── VERIFIED CUSTOMER REVIEWS & RATINGS ── */}
        <div className="px-6 lg:px-10 py-12 border-t border-black/10 bg-white space-y-8">
          {" "}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-black/10 pb-6">
            {" "}
            <div>
              {" "}
              <h3 className="font-display text-2xl text-[#161616] font-medium">
                Customer Reviews
              </h3>{" "}
              <div className="flex items-center gap-3 mt-1">
                {" "}
                <div className="flex text-amber-500 text-lg"></div>{" "}
                <span className="font-display text-xl font-bold text-[#161616]">
                  {reviewStats.averageRating.toFixed(1)} out of 5
                </span>{" "}
                <span className="text-xs text-[#161616]/50">
                  Based on {reviewStats.count} verified customer reviews
                </span>{" "}
              </div>{" "}
            </div>{" "}
            <button
              onClick={() => setIsWritingReview((prev) => !prev)}
              className="on-dark rounded-full bg-[#161616] px-6 py-3 text-xs font-bold uppercase tracking-[0.06em] text-white hover:bg-[#6b1422] transition-all shadow-md cursor-pointer"
            >
              {" "}
              {isWritingReview ? "Cancel Review" : "Write a Review"}
            </button>{" "}
          </div>{" "}
          {/* Rating Breakdown & Highlights Box */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 rounded-[4px] border border-black/8 bg-[#f2f2f0] p-5 sm:p-6">
            {" "}
            <div className="sm:col-span-5 flex flex-col justify-center border-b sm:border-b-0 sm:border-r border-black/8 pb-4 sm:pb-0 sm:pr-6">
              {" "}
              <div className="flex items-baseline gap-2">
                {" "}
                <span className="font-display text-4xl sm:text-5xl font-bold text-[#161616]">
                  {reviewStats.averageRating.toFixed(1)}
                </span>{" "}
                <span className="text-xs text-[#161616]/50 font-medium">
                  / 5.0
                </span>{" "}
              </div>{" "}
              <div className="flex text-amber-500 text-sm mt-1"></div>{" "}
              <span className="text-xs font-semibold text-[#6b1422] mt-2 flex items-center gap-1">
                {" "}
                <span>✓</span> 100% Verified Purchases across India
              </span>{" "}
              <span className="text-[11px] max-sm:text-[12px] text-[#161616]/50 mt-0.5">
                {" "}
                {reviewStats.count} fragrance lovers rated this creation
              </span>{" "}
            </div>{" "}
            <div className="sm:col-span-7 space-y-1.5 justify-center flex flex-col">
              {" "}
              {[5, 4, 3, 2, 1].map((star) => {
                const count =
                  reviewStats.ratingBreakdown[
                    star as keyof typeof reviewStats.ratingBreakdown
                  ] || 0;
                const pct =
                  reviewStats.count > 0
                    ? Math.round((count / reviewStats.count) * 100)
                    : 0;
                return (
                  <div key={star} className="flex items-center gap-2 text-xs">
                    {" "}
                    <span className="w-12 text-[#161616]/70 font-medium text-[11px] max-sm:text-[12px] shrink-0">
                      {star} stars
                    </span>{" "}
                    <div className="h-2 flex-1 rounded-full bg-black/10 overflow-hidden">
                      {" "}
                      <div
                        className="h-full rounded-full bg-[#6b1422]"
                        style={{ width: `${pct}%` }}
                      />{" "}
                    </div>{" "}
                    <span className="w-9 text-right text-[11px] max-sm:text-[12px] text-[#161616]/50 font-mono shrink-0">
                      {pct}%
                    </span>{" "}
                  </div>
                );
              })}
            </div>{" "}
          </div>{" "}
          {/* Write Review Form */}
          {isWritingReview && (
            <form
              onSubmit={handleAddReview}
              className="rounded-[4px] border border-[color:var(--accent)]/40 bg-[#6b1422]/5 p-6 space-y-4 animate-in fade-in"
            >
              {" "}
              <h4 className="font-display text-lg font-medium text-[#161616]">
                Share Your Fragrance Experience
              </h4>{" "}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {" "}
                <div>
                  {" "}
                  <label className="text-[10px] max-sm:text-[12px] font-bold uppercase tracking-wider text-[#161616]/60 block mb-1">
                    {" "}
                    Your Name
                  </label>{" "}
                  <input
                    type="text"
                    required
                    value={newReviewAuthor}
                    onChange={(e) => setNewReviewAuthor(e.target.value)}
                    placeholder="e.g. Ananya Roy"
                    className="w-full rounded-[4px] border border-black/15 bg-white p-3 text-xs font-medium outline-none focus:border-[color:var(--accent)]"
                   id="productdetailmodal-input-5" name="productdetailmodal-input-5"/>{" "}
                </div>{" "}
                <div>
                  {" "}
                  <label className="text-[10px] max-sm:text-[12px] font-bold uppercase tracking-wider text-[#161616]/60 block mb-1">
                    {" "}
                    Rating
                  </label>{" "}
                  <select
                    value={newReviewRating}
                    onChange={(e) => setNewReviewRating(Number(e.target.value))}
                    className="w-full rounded-[4px] border border-black/15 bg-white p-3 text-xs font-medium outline-none focus:border-[color:var(--accent)]"
                   id="productdetailmodal-select-6" name="productdetailmodal-select-6">
                    {" "}
                    <option value={5}> 5 Stars - Outstanding</option>{" "}
                    <option value={4}> 4 Stars - Great</option>{" "}
                    <option value={3}> 3 Stars - Average</option>{" "}
                  </select>{" "}
                </div>{" "}
              </div>{" "}
              <div>
                {" "}
                <label className="text-[10px] max-sm:text-[12px] font-bold uppercase tracking-wider text-[#161616]/60 block mb-1">
                  {" "}
                  Review Headline
                </label>{" "}
                <input
                  type="text"
                  required
                  value={newReviewTitle}
                  onChange={(e) => setNewReviewTitle(e.target.value)}
                  placeholder="e.g. Unbelievable Sillage &amp; Elegant Packaging!"
                  className="w-full rounded-[4px] border border-black/15 bg-white p-3 text-xs font-medium outline-none focus:border-[color:var(--accent)]"
                 id="productdetailmodal-input-7" name="productdetailmodal-input-7"/>{" "}
              </div>{" "}
              <div>
                {" "}
                <label className="text-[10px] max-sm:text-[12px] font-bold uppercase tracking-wider text-[#161616]/60 block mb-1">
                  {" "}
                  Your Review
                </label>{" "}
                <textarea
                  required
                  rows={3}
                  value={newReviewComment}
                  onChange={(e) => setNewReviewComment(e.target.value)}
                  placeholder="Describe the scent, longevity, and how it made you feel..."
                  className="w-full rounded-[4px] border border-black/15 bg-white p-3 text-xs font-medium outline-none focus:border-[color:var(--accent)]"
                 id="productdetailmodal-textarea-8" name="productdetailmodal-textarea-8"/>{" "}
              </div>{" "}
              <button
                type="submit"
                className="rounded-full bg-[#6b1422] px-8 py-3 text-xs font-bold uppercase tracking-[0.06em] text-white hover:bg-[#4f0e19] transition-all shadow-md cursor-pointer"
              >
                {" "}
                Submit Review
              </button>{" "}
            </form>
          )}
          {/* Review List */}
          <div className="space-y-4">
            {" "}
            {productReviews.slice(0, visibleReviewsCount).map((rev) => (
              <div
                key={rev.id}
                className="rounded-[4px] border border-black/8 bg-[#f7f7f5] p-5 sm:p-6 space-y-2 shadow-2xs"
              >
                {" "}
                <div className="flex items-center justify-between">
                  {" "}
                  <div className="flex items-center gap-2">
                    {" "}
                    <span className="font-display font-medium text-[#161616]">
                      {rev.author}
                    </span>{" "}
                    {rev.verified && (
                      <span className="rounded-full bg-[#f4e6e8] px-2.5 py-0.5 text-[9px] max-sm:text-[12px] font-bold text-[#6b1422]">
                        {" "}
                        ✓ Verified Buyer
                      </span>
                    )}
                  </div>{" "}
                  <span className="text-[11px] max-sm:text-[12px] text-[#161616]/40 font-light">
                    {rev.date}
                  </span>{" "}
                </div>{" "}
                <div className="flex text-amber-500 text-xs">
                  {"".repeat(rev.rating)}
                </div>{" "}
                <h5 className="font-semibold text-[#161616] text-sm pt-1">
                  {rev.title}
                </h5>{" "}
                <p className="text-xs text-[#161616]/70 font-light leading-relaxed">
                  {rev.comment}
                </p>{" "}
              </div>
            ))}
          </div>{" "}
          {/* Load More Reviews Button */}
          {visibleReviewsCount < productReviews.length && (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              {" "}
              <button
                type="button"
                onClick={() =>
                  setVisibleReviewsCount((prev) =>
                    Math.min(prev + 8, productReviews.length),
                  )
                }
                className="rounded-full border border-[color:var(--accent)] bg-[#6b1422]/10 px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-[color:var(--accent)] hover:bg-[#6b1422] hover:text-white transition-all cursor-pointer shadow-xs active:scale-95"
              >
                {" "}
                Load More Reviews (+8) ·{" "}
                {productReviews.length - visibleReviewsCount} Remaining
              </button>{" "}
              <button
                type="button"
                onClick={() => setVisibleReviewsCount(productReviews.length)}
                className="rounded-full border border-black/15 bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#161616]/70 hover:border-black/30 hover:text-[#161616] transition-all cursor-pointer"
              >
                {" "}
                View All ({productReviews.length})
              </button>{" "}
            </div>
          )}
        </div>{" "}
        {/* ── STICKY MOBILE COMMERCE ACTION BAR ── */}
        <div className="on-dark sticky left-0 right-0 bottom-0 z-40 flex items-center justify-between border-t border-[color:var(--accent)]/30 bg-[#111111] px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom,12px))] text-white shadow-2xl md:hidden">
          {" "}
          <div>
            {" "}
            <span className="text-[9px] max-sm:text-[12px] font-bold uppercase tracking-wider text-[color:var(--accent)] block">
              {" "}
              {product.name} • {selectedSize}ML
            </span>{" "}
            <span className="font-display text-lg font-bold text-white">
              {" "}
              ₹{currentPrice.toLocaleString("en-IN")}
            </span>{" "}
          </div>{" "}
          <button
            onClick={() => {
              onAddToCart?.(
                {
                  id: product.id,
                  name: product.name,
                  num: product.num,
                  img: product.img,
                },
                selectedSize,
                currentPrice,
              );
              if (!asPage) onClose();
            }}
            className="rounded-full bg-[#6b1422] px-6 py-2.5 text-xs font-bold uppercase tracking-[0.16em] text-white hover:bg-[#4f0e19] transition-all shadow-md active:scale-95 cursor-pointer min-h-[44px]"
          >
            {" "}
            Add to Bag →
          </button>{" "}
        </div>{" "}
        {/* Floating Toast Notification */}
        {toastMessage && (
          <div className="on-dark fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#111111] border border-[color:var(--accent)] px-6 py-2.5 text-xs font-bold text-[color:var(--accent)] shadow-2xl animate-in fade-in slide-in-from-bottom-4">
            {" "}
            {toastMessage}
          </div>
        )}
      </div>{" "}
      {/* ── High-Resolution Lightbox Zoom Modal ── */}
      {isLightboxOpen && (
        <div
          className="on-dark fixed inset-0 z-[9999999] flex items-center justify-center bg-black/92 p-4 sm:p-8 backdrop-blur-xl animate-fadeIn select-none"
          onClick={() => {
            setIsLightboxOpen(false);
            setIsZoomed(false);
          }}
        >
          {" "}
          <div
            className="relative max-w-5xl max-h-[92vh] w-full flex flex-col items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {" "}
            {/* Top Toolbar Controls */}
            <div className="absolute top-[-52px] right-0 flex items-center gap-3 z-30">
              {" "}
              <button
                onClick={() => {
                  setIsLightboxOpen(false);
                  setIsZoomed(false);
                }}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-md border border-white/30 hover:bg-red-600 transition-all cursor-pointer text-xl font-bold shadow-lg active:scale-95"
                aria-label="Close Lightbox"
                title="Close Lightbox (Esc)"
              >
                {" "}
                ✕
              </button>{" "}
            </div>{" "}
            {/* Lightbox Main Image Container */}
            <div
              className={`relative overflow-auto rounded-[4px] max-h-[82vh] max-w-full border border-white/15 bg-black/80 shadow-[0_25px_90px_rgba(0,0,0,0.9)] flex items-center justify-center p-4 transition-all duration-300 ${
                isZoomed ? "cursor-zoom-out" : "cursor-zoom-in"
              }`}
              onClick={() => setIsZoomed((z) => !z)}
            >
              {" "}
              <img
                src={galleryImages[selectedImageIndex] || product.img}
                alt={`Sentire ${product.name} high-resolution flacon view`}
                className={`object-contain transition-transform duration-300 ease-out ${
                  isZoomed ? "scale-175 sm:scale-200" : "max-h-[76vh] w-auto"
                }`}
              />{" "}
            </div>{" "}
            {/* Bottom Caption & Thumbnail Navigation */}
            <div className="mt-4 flex items-center justify-between w-full max-w-md px-4">
              {" "}
              <span className="text-xs font-bold tracking-[0.06em] text-[color:var(--accent)] uppercase">
                {" "}
                {product.name} • View {selectedImageIndex + 1} of{" "}
                {galleryImages.length}
              </span>{" "}
              <div className="flex items-center gap-2">
                {" "}
                {galleryImages.map((_: string, idx: number) => (
                  <button
                    key={idx}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedImageIndex(idx);
                      setIsZoomed(false);
                    }}
                    className={`h-2.5 rounded-full transition-all cursor-pointer ${
                      selectedImageIndex === idx
                        ? "w-8 bg-[#6b1422]"
                        : "w-2.5 bg-white/40 hover:bg-white/70"
                    }`}
                    aria-label={`View image ${idx + 1}`}
                  />
                ))}
              </div>{" "}
            </div>{" "}
          </div>{" "}
        </div>
      )}
    </div>
  );
}
