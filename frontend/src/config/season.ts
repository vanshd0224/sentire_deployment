/**
 * The Christmas dressing (navbar notch, fairy lights, Santa) runs from
 * 1 December to 6 January, on the visitor's own clock — it switches itself
 * off after the season. `?xmas` in the address turns it on any day, to check.
 */
export function isChristmasSeason(now = new Date()): boolean {
  if (typeof window !== "undefined" && /[?&]xmas\b/.test(window.location.search)) return true;
  const m = now.getMonth();
  return m === 11 || (m === 0 && now.getDate() <= 6);
}

/** The line in the navbar notch: the countdown, then the New Year. */
export function christmasLine(now = new Date()): string {
  const y = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
  const christmas = new Date(y, 11, 25);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((christmas.getTime() - today.getTime()) / 86400000);
  if (days > 1) return `${days} days to Christmas`;
  if (days === 1) return "Christmas Eve";
  if (days === 0) return "Merry Christmas";
  if (now.getMonth() === 11) return "New Year gifting is on";
  return "Happy New Year";
}
