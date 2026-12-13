import { useEffect, useState } from "react";
import { readChoice, saveChoice, type DiscountOption } from "../utils/discountChoice";

/** The current pick of the customer (shared by the bag page and the side bag). */
export function useDiscountChoice(): [string | null, (id: string | null) => void] {
  const [choice, setChoice] = useState<string | null>(() => readChoice());
  useEffect(() => {
    const sync = () => setChoice(readChoice());
    window.addEventListener("sentire:discount-choice", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("sentire:discount-choice", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return [choice, saveChoice];
}

/**
 * The discount line of the bag: what is applied, and (when there's more than
 * one) a "Change" list of every discount this bag qualifies for.
 */
export default function DiscountRow({
  options,
  chosen,
  onChoose,
}: {
  options: DiscountOption[];
  chosen: DiscountOption | null;
  onChoose: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  if (!chosen) return null;
  const best = options[0];
  return (
    <div style={{ color: "#6b1422", fontSize: "12px" }}>
      <div className="flex justify-between items-baseline gap-2">
        <span style={{ fontWeight: 600 }}>
          {chosen.label}
          {chosen.id === best.id && options.length > 1 && (
            <span style={{ fontWeight: 500, opacity: 0.75 }}> · best price</span>
          )}
          {options.length > 1 && (
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              className="ml-2 underline underline-offset-2"
              style={{ fontSize: "11px", fontWeight: 600 }}
              aria-expanded={open}
            >
              {open ? "Done" : "Change"}
            </button>
          )}
        </span>
        <span style={{ fontWeight: 600 }}>-₹{chosen.amount.toLocaleString("en-IN")}</span>
      </div>
      {open && (
        <div role="radiogroup" aria-label="Choose your discount" className="mt-2 space-y-1.5">
          <p style={{ fontSize: "10.5px", color: "#111", opacity: 0.6 }}>One discount per order. Pick the one you want:</p>
          {options.map((o) => (
            <label
              key={o.id}
              className="flex cursor-pointer items-start gap-2 rounded-[6px] border px-2.5 py-2"
              style={{
                borderColor: o.id === chosen.id ? "#6b1422" : "rgba(17,17,17,.12)",
                background: o.id === chosen.id ? "rgba(107,20,34,.06)" : "transparent",
                color: "#111",
              }}
            >
              <input
                type="radio"
                name="sentire-discount"
                checked={o.id === chosen.id}
                onChange={() => onChoose(o.id)}
                className="mt-0.5 accent-[#6b1422]"
              />
              <span className="flex-1">
                <span style={{ fontWeight: 600, fontSize: "12px" }}>{o.label}</span>
                <span className="block" style={{ fontSize: "10.5px", opacity: 0.65 }}>
                  {o.detail}
                </span>
              </span>
              <span style={{ fontWeight: 700, fontSize: "12px", color: "#6b1422" }}>
                -₹{o.amount.toLocaleString("en-IN")}
              </span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
