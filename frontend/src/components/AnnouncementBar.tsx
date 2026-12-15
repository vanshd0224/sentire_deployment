import { isChristmasSeason } from "../config/season";
const baseItems = [
  {
    text: "GET FLAT ₹100 OFF ON ORDERS ABOVE ₹999 - USE CODE PC100",
    icon: "",
  },
  {
    text: "GET FLAT ₹200 OFF ON ORDERS ABOVE ₹1,999 - USE CODE PC200",
    icon: "",
  },
  {
    text: "5% OFF WHEN YOU PAY ONLINE: UPI, CARDS & MORE",
    icon: "",
  },
  {
    text: "35%+ EXTRAIT DE PARFUM",
    icon: "",
  },
  {
    text: "COMPLIMENTARY SHIPPING ON ALL ORDERS ABOVE ₹999",
    icon: "",
  },
];

// Christmas: the hamper offers lead the bar
const xmasItems = [
  { text: "🎄 CHRISTMAS: ANY 3 × 50 ML FOR ₹2,999", icon: "" },
  { text: "🎁 2 × 50 ML UNDER ₹2,200 FOR ₹2,199", icon: "" },
  { text: "BUY 2 × 50 ML OF ₹2,200+, GET A DISCOVERY SET FREE", icon: "" },
  { text: "FREE 10 ML WITH A 50 ML", icon: "" },
  { text: "🎅 CODE SECRETSANTA: EXTRA 7% OFF", icon: "" },
  { text: "5% OFF WHEN YOU PAY ONLINE: UPI, CARDS & MORE", icon: "" },
  { text: "COMPLIMENTARY SHIPPING ON ALL ORDERS ABOVE ₹999", icon: "" },
];
const items = isChristmasSeason() ? xmasItems : baseItems;

export default function AnnouncementBar() {
  const xmas = isChristmasSeason();
  return (
    <>
      {" "}
      <style>{`
        @keyframes marqueeScroll {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        .sentire-announcement-bar {
          display: block !important;
          background-color: ${xmas ? "#7d0f1f" : "#000000"} !important;
          border-bottom: 1px solid rgba(107,20,34, 0.25);
        }
        .sentire-marquee-track {
          display: flex;
          width: max-content;
          animation: marqueeScroll 28s linear infinite;
        }
      `}</style>{" "}
      <div className="sentire-announcement-bar w-full text-[#f2f2f0] overflow-hidden select-none py-2 z-50 flex items-center min-h-[30px] sm:min-h-[34px]">
        <div className="sentire-marquee-track text-[9.5px] sm:text-[11px] font-sans font-bold tracking-[0.08em] uppercase text-white leading-none">
          {" "}
          {/* First Loop */}
          {items.map((item, i) => (
            <span
              key={`m1-${i}`}
              className="inline-flex items-center whitespace-nowrap px-4 sm:px-8"
            >
              {" "}
              <span>{item.text}</span>{" "}
              <span className="ml-4 sm:ml-8 text-[color:var(--accent)]">
                {xmas ? <span style={{ color: "#f3cf73" }}>❄</span> : item.icon}
              </span>{" "}
            </span>
          ))}
          {/* Duplicate Loop for Infinite Seamless Scroll */}
          {items.map((item, i) => (
            <span
              key={`m2-${i}`}
              className="inline-flex items-center whitespace-nowrap px-4 sm:px-8"
            >
              {" "}
              <span>{item.text}</span>{" "}
              <span className="ml-4 sm:ml-8 text-[color:var(--accent)]">
                {xmas ? <span style={{ color: "#f3cf73" }}>❄</span> : item.icon}
              </span>{" "}
            </span>
          ))}
        </div>{" "}
      </div>{" "}
    </>
  );
}
