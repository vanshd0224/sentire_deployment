import { useState, type FormEvent } from "react";
import type { CartItem } from "./CartPage";
import { ENGRAVING_FEE, niceDate } from "../utils/engraving";

const field =
  "mt-1 block w-full min-h-[44px] rounded-[4px] border border-[#111111]/25 bg-white px-3 text-[16px] sm:text-[14px] text-[#111111] focus:border-[#4f0e19] focus:outline-none";

/**
 * Engraving for one line of the bag, on that line's own card, so it is clear
 * which bottle gets which name. A line of several bottles gives one of them
 * the engraving; that one then has a card of its own (App: handleEngraveLine).
 */
export default function EngraveLine({ item, onEngrave }: { item: CartItem; onEngrave: (lineId: string, text: string, date: string) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [date, setDate] = useState("");
  const done = Boolean(item.isPersonalised);
  const name = item.name.replace(/\s*Extrait.*$/i, "").trim();

  const start = () => {
    setText(item.engravingText || "");
    setDate((item.engravingDate || "").replace(/^(\d\d)\.(\d\d)\.(\d{4})$/, "$3-$2-$1"));
    setOpen(true);
  };
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !date.trim()) return;
    onEngrave(item.id, text.trim(), date.trim());
    setOpen(false);
  };

  if (open)
    return (
      <form onSubmit={save} className="rounded-[4px] border border-[#4f0e19]/40 bg-[#f7f1ef] p-3">
        <p className="text-[14px] font-bold text-[#111111]">
          Engraving on {name} {item.size} ml
        </p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <label className="min-w-0 text-[12px] font-semibold text-[#111111]/75">
            Name
            <input autoFocus type="text" name="engrave-name" autoComplete="off" maxLength={15} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Vansh" className={field} />
          </label>
          <label className="min-w-0 text-[12px] font-semibold text-[#111111]/75">
            Date (optional)
            <input type="date" name="engrave-date" value={date} onChange={(e) => setDate(e.target.value)} className={field} />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="submit" disabled={!text.trim() && !date.trim()} className="on-dark min-h-[44px] flex-1 rounded-full bg-[#4f0e19] px-4 text-[14px] font-bold text-white disabled:opacity-40">
            {done ? "Save engraving" : `Engrave this bottle +₹${ENGRAVING_FEE}`}
          </button>
          <button type="button" onClick={() => setOpen(false)} className="min-h-[44px] px-3 text-[14px] font-semibold text-[#111111]/70 hover:underline">
            Cancel
          </button>
        </div>
      </form>
    );

  if (done)
    return (
      <div className="flex flex-wrap items-center justify-between gap-x-3 rounded-[4px] border border-[#4f0e19]/30 bg-[#f7f1ef] px-3 py-1.5">
        <p className="min-w-0 py-1 text-[13px] leading-snug text-[#111111]">
          <span className="font-bold text-[#4f0e19]">✓ Will be engraved:</span>{" "}
          <span className="break-words font-bold">{[item.engravingText && `“${item.engravingText}”`, niceDate(item.engravingDate)].filter(Boolean).join(" · ")}</span>
          <span className="block text-[12px] text-[#111111]/65">
            {item.quantity > 1 ? `The same on all ${item.quantity} bottles, +₹${ENGRAVING_FEE} each` : `+₹${ENGRAVING_FEE}, in the price above`}
          </span>
        </p>
        <span className="-mx-2 flex shrink-0 gap-1 text-[13px] font-semibold text-[#4f0e19]">
          <button type="button" onClick={start} aria-label={`Change the engraving on ${name}`} className="min-h-[40px] px-2 underline underline-offset-2">
            Change
          </button>
          <button type="button" onClick={() => onEngrave(item.id, "", "")} aria-label={`Take the engraving off ${name}`} className="min-h-[40px] px-2 underline underline-offset-2">
            Take off
          </button>
        </span>
      </div>
    );

  return (
    <button type="button" onClick={start} className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[4px] border border-dashed border-[#111111]/35 px-3 text-left text-[13px] font-semibold text-[#111111] hover:border-[#4f0e19] hover:text-[#4f0e19]">
      <span>{item.quantity > 1 ? `Engrave a name on one of these ${item.quantity}` : `Engrave a name on this ${name}`}</span>
      <span className="shrink-0">+₹{ENGRAVING_FEE}</span>
    </button>
  );
}
