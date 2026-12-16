/*
 * When an order placed today should arrive, from the courier's estimate for a
 * pincode ("3 Days", "2 - 3 Days"): the slowest day of it, plus a day for us
 * to dispatch. An estimate, and worded as one.
 */
const DISPATCH_DAYS = 1;

type PincodeAnswer = { serviceable?: boolean; express?: boolean; source?: string; estimated_days?: string };

export function arrivalNote(answer: PincodeAnswer, now = new Date()): { text: string; christmas: boolean | null } | null {
  // only the courier's own answer (or our Jaipur delivery) earns a date: the
  // server's fallback is a guess by region, and a date on it would be a promise
  if (!answer.serviceable || !(answer.express || answer.source === "shiprocket_api")) return null;
  const days = String(answer.estimated_days ?? "").match(/\d+/g)?.map(Number);
  if (!days?.length) return null;
  const by = new Date(now.getFullYear(), now.getMonth(), now.getDate() + Math.max(...days) + DISPATCH_DAYS);
  const date = by.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
  const beforeChristmas = now.getMonth() === 11 && now.getDate() <= 24;
  return {
    text: `Order today, expected by ${date}`,
    christmas: beforeChristmas ? by < new Date(now.getFullYear(), 11, 25) : null,
  };
}
