/** Added to the price of a 50 ml bottle with a name or date on it. */
export const ENGRAVING_FEE = 200;

/** "2026-12-25" reads as "25 Dec 2026". */
export const niceDate = (d = "") =>
  /^\d{4}-\d\d-\d\d$/.test(d) ? new Date(`${d}T00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : d;
