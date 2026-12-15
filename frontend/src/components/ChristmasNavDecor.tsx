import { useEffect, useState } from "react";
import { christmasLine } from "../config/season";

/**
 * Christmas dressing for the header: a string of fairy lights hanging under
 * it, and a curved notch dipping from its middle with the countdown and a
 * swinging bauble. Purely decorative except the notch, which opens the
 * perfumes. Render it only in season (see config/season).
 */

const COLOURS = ["#d62839", "#f4c542", "#2a9d5c", "#fff1d0"];

export default function ChristmasNavDecor({
  hidden = false,
  onShop,
}: {
  hidden?: boolean;
  onShop?: () => void;
}) {
  const [swags, setSwags] = useState(() =>
    typeof window !== "undefined" && window.innerWidth < 640 ? 5 : 10,
  );
  useEffect(() => {
    const fit = () => setSwags(window.innerWidth < 640 ? 5 : 10);
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  // each swag of wire sags SAG px; two bulbs hang on it
  const SAG = 14;
  const bulbs: { x: number; y: number; c: string }[] = [];
  for (let i = 0; i < swags; i++) {
    for (const t of [0.3, 0.7]) {
      const n = bulbs.length;
      bulbs.push({
        x: ((i + t) / swags) * 100,
        y: 2 * t * (1 - t) * SAG * 2,
        c: COLOURS[n % COLOURS.length],
      });
    }
  }
  const wire = Array.from({ length: swags }, (_, i) => {
    const x0 = (i / swags) * 1000;
    const x1 = ((i + 1) / swags) * 1000;
    return `${i ? "" : `M${x0},1 `}Q${(x0 + x1) / 2},${SAG * 2} ${x1},1`;
  }).join(" ");

  return (
    <>
      <style>{`
        .xmas-lights { position:absolute; left:0; right:0; top:100%; height:${SAG + 14}px; pointer-events:none; z-index:1; }
        .xmas-bulb { position:absolute; width:7px; height:10px; margin-left:-3.5px;
          border-radius:50% 50% 50% 50% / 60% 60% 42% 42%;
          }
        .xmas-string { position:absolute; inset:0; animation: xmasTwinkle 2.4s ease-in-out infinite; }
        .xmas-string + .xmas-string { animation-delay: -1.2s; }
        .xmas-bulb::before { content:''; position:absolute; left:1.5px; top:-3px; width:4px; height:4px; border-radius:1px; background:#3b3b3b; }
        @keyframes xmasTwinkle { 0%,100% { opacity:1; } 50% { opacity:.45; } }

        .xmas-notch { position:absolute; top:calc(100% - 1px); left:50%; transform:translateX(-50%);
          z-index:2; display:block; border:0; padding:0; background:none; cursor:pointer;
          transition: opacity .25s ease, transform .25s ease; }
        .xmas-notch.is-hidden { opacity:0; pointer-events:none; transform:translate(-50%,-6px); }
        .xmas-notch svg.body { display:block; }
        .xmas-notch .line { position:absolute; left:0; right:0; top:0; display:flex; align-items:center; justify-content:center; gap:6px;
          color:#fbe9c9; font-family: var(--font-sans, inherit); font-size:11.5px; letter-spacing:.06em; white-space:nowrap; }
        .xmas-notch .line b { font-weight:600; color:#f4c542; }
        .xmas-notch:hover .line b { text-decoration: underline; text-underline-offset: 3px; }
        .xmas-bauble { position:absolute; left:50%; top:100%; width:2px; margin-left:-1px; transform-origin: top center;
          animation: xmasSwing 3.2s ease-in-out infinite; pointer-events:none; }
        .xmas-bauble i { display:block; width:1px; height:9px; margin:0 auto; background:#b08d3c; }
        .xmas-bauble span { display:block; width:11px; height:11px; margin-left:-4.5px; border-radius:50%;
          background: radial-gradient(circle at 35% 30%, #fff3c4 0 12%, #e2b13c 35%, #9c6b12 100%);
          box-shadow: 0 2px 5px rgba(0,0,0,.25); }
        @keyframes xmasSwing { 0%,100% { transform: rotate(9deg); } 50% { transform: rotate(-9deg); } }

        @media (max-width: 640px) { .xmas-notch .line { font-size:10.5px; } .xmas-notch .shop, .xmas-bauble { display:none; } }
        @media (prefers-reduced-motion: reduce) { .xmas-string, .xmas-bauble { animation:none; } }
      `}</style>

      <div className="xmas-lights" aria-hidden>
        <svg
          viewBox={`0 0 1000 ${SAG + 4}`}
          preserveAspectRatio="none"
          width="100%"
          height={SAG + 4}
          style={{ position: "absolute", top: 0, left: 0 }}
        >
          <path d={wire} fill="none" stroke="#3a3a3a" strokeOpacity={0.55} strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
        </svg>
        {[0, 1].map((turn) => (
          <span key={turn} className="xmas-string">
            {bulbs.map((b, i) =>
              i % 2 === turn ? (
                <span key={i} className="xmas-bulb" style={{ left: `${b.x}%`, top: b.y + 2, background: b.c, boxShadow: `0 0 7px 1px ${b.c}` }} />
              ) : null,
            )}
          </span>
        ))}
      </div>

      <Notch hidden={hidden} onShop={onShop} />
    </>
  );
}

function Notch({ hidden, onShop }: { hidden: boolean; onShop?: () => void }) {
  const narrow = typeof window !== "undefined" && window.innerWidth < 640;
  const W = narrow ? 196 : 300;
  const H = narrow ? 27 : 32;
  const r = 14; // the curved shoulders where it leaves the header
  const br = 13; // its rounded bottom corners
  const d = `M0,0 Q${r},0 ${r},${r} V${H - br} Q${r},${H} ${r + br},${H} H${W - r - br} Q${W - r},${H} ${W - r},${H - br} V${r} Q${W - r},0 ${W},0 Z`;

  return (
    <button
      type="button"
      className={`xmas-notch${hidden ? " is-hidden" : ""}`}
      onClick={onShop}
      aria-label={`${christmasLine()} — shop perfumes`}
      style={{ width: W, height: H }}
    >
      <svg className="body" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden>
        <defs>
          <linearGradient id="xmasNotchFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#5a0f1c" />
            <stop offset="1" stopColor="#7d1a2b" />
          </linearGradient>
        </defs>
        <path d={d} fill="url(#xmasNotchFill)" />
      </svg>
      <span className="line" style={{ height: H }}>
        <Snowflake />
        <span>{christmasLine()}</span>
        <span className="shop">
          · <b>Shop gifts</b>
        </span>
      </span>
      <span className="xmas-bauble" aria-hidden>
        <i />
        <span />
      </span>
    </button>
  );
}

function Snowflake() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#f4c542" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 2 3-2M9 20l3-2 3 2" />
    </svg>
  );
}

/** A small Santa hat that sits on the logo's first letter. */
export function SantaHat({ size = 26, style }: { size?: number; style?: React.CSSProperties }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      aria-hidden
      style={{ position: "absolute", pointerEvents: "none", zIndex: 2, ...style }}
    >
      <path d="M5 29 Q11 9 27 7 Q36 6 37 18 Q32 14 28 16 Q26 22 31 29 Z" fill="#c8102e" />
      <path d="M27 7 Q36 6 37 18 Q34 15.5 31 15.5 Q33 10 27 7 Z" fill="#8e0a1f" opacity=".45" />
      <circle cx="37" cy="19" r="4.2" fill="#fff" stroke="#d9d4cc" strokeWidth=".8" />
      <rect x="2.5" y="26.5" width="31" height="8" rx="4" fill="#fff" stroke="#d9d4cc" strokeWidth=".8" />
    </svg>
  );
}
