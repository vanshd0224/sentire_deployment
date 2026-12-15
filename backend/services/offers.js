/**
 * Christmas hamper offers, as the bag works them out
 * (frontend/src/utils/offers.ts) — keep the two in step.
 *  - Buy 3 for ₹2999: any 50 ml bottles. An order on it gets no free
 *    Discovery Set or 10 ml.
 *  - Buy 2 for ₹2199: 50 ml bottles under ₹2,200
 *  - Buy 2 of the ₹2,200+ 50 ml bottles: a Discovery Set free
 *  - Every 50 ml bottle not in another offer: one 10 ml free
 * Each bottle counts towards one offer; the best total for the customer wins.
 * Live from 1 Dec to 6 Jan (India time).
 */
const HIGH_MIN = 2200; // two of these earn a Discovery Set; cheaper ones pair for ₹2,199
const BUY3 = 2999;
const BUY2 = 2199;

function inSeason(now = new Date()) {
  const ist = new Date(now.getTime() + 5.5 * 3600 * 1000);
  const m = ist.getUTCMonth();
  const d = ist.getUTCDate();
  return m === 11 || (m === 0 && d <= 6);
}

function kind(meta) {
  if (!meta) return null;
  if (meta.handle === 'discovery-set') return 'disc';
  const size = /50\s*ML/i.test(meta.title) ? 50 : /10\s*ML/i.test(meta.title) ? 10 : 0;
  if (size === 50) return meta.price >= HIGH_MIN ? 'high' : 'low';
  if (size === 10) return 'mini';
  return null;
}

/**
 * lines: [{ variant_id, quantity }] (not bundle bottles);
 * meta: Map variant id -> { handle, title, price }.
 * Returns { amount, buy3 }: the saving in rupees, and whether the order is on
 * "3 for ₹2,999" (nothing else goes with that).
 */
function bestOffer(lines, meta, now = new Date()) {
  if (!inSeason(now)) return { amount: 0, buy3: false };
  const units = { low: [], high: [], mini: [], disc: [] };
  for (const l of lines) {
    const m = meta.get(String(l.variant_id));
    const k = kind(m);
    if (!k) continue;
    for (let i = 0; i < (Number(l.quantity) || 0); i++) units[k].push(m.price);
  }
  for (const k of Object.keys(units)) units[k].sort((a, b) => b - a);
  const { low, high, mini, disc } = units;
  const sum = (a, n) => a.slice(0, n).reduce((s, x) => s + x, 0);
  let best = { amount: 0, buy3: false };
  // Buy 3 takes the dearest bottles (any 50 ml); the rest can pair up
  const fifty = [...low.map((p) => ({ p, low: true })), ...high.map((p) => ({ p, low: false }))].sort((x, y) => y.p - x.p);
  for (let a = 0; a * 3 <= fifty.length; a++) {
    const left = fifty.slice(a * 3);
    const leftLow = left.filter((u) => u.low).map((u) => u.p);
    const leftHigh = left.length - leftLow.length;
    const buy3Save = fifty.slice(0, a * 3).reduce((s, u) => s + u.p, 0) - a * BUY3;
    for (let b = 0; b * 2 <= leftLow.length; b++) {
      const groupSave = buy3Save + sum(leftLow, b * 2) - b * BUY2;
      // an order on "3 for 2999" gets no free Discovery Set or 10 ml
      for (let c = 0; c * 2 <= (a ? 0 : leftHigh); c++) {
        const discSave = a ? 0 : sum(disc, Math.min(c, disc.length));
        const rest = leftLow.length - b * 2 + leftHigh - c * 2;
        const miniSave = a ? 0 : sum(mini, Math.min(rest, mini.length));
        const amount = Math.round(groupSave + discSave + miniSave);
        if (amount > best.amount) best = { amount, buy3: a > 0 };
      }
    }
  }
  return best;
}

module.exports = { bestOffer, inSeason };
