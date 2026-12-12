/**
 * Christmas hamper offers, as the bag works them out
 * (frontend/src/utils/offers.ts) — keep the two in step.
 *  - Buy 3 for ₹2999 / Buy 2 for ₹2199: 50 ml bottles priced up to ₹1,700
 *  - Buy 2 of the ₹1,900+ 50 ml bottles: a Discovery Set free
 *  - Every 50 ml bottle not in another offer: one 10 ml free
 * Each bottle counts towards one offer; the best total for the customer wins.
 * Live from 1 Dec to 6 Jan (India time).
 */
const LOW_MAX = 1700;
const HIGH_MIN = 1900;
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
  if (size === 50 && meta.price <= LOW_MAX) return 'low';
  if (size === 50 && meta.price >= HIGH_MIN) return 'high';
  if (size === 10) return 'mini';
  return null;
}

/**
 * lines: [{ variant_id, quantity }] (not bundle bottles);
 * meta: Map variant id -> { handle, title, price }.
 * Returns the saving in rupees.
 */
function bestOffer(lines, meta, now = new Date()) {
  if (!inSeason(now)) return 0;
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
  let best = 0;
  for (let a = 0; a * 3 <= low.length; a++) {
    for (let b = 0; a * 3 + b * 2 <= low.length; b++) {
      const used = a * 3 + b * 2;
      const groupSave = sum(low, used) - a * BUY3 - b * BUY2;
      for (let c = 0; c * 2 <= high.length; c++) {
        const discSave = sum(disc, Math.min(c, disc.length));
        const rest = low.length - used + high.length - c * 2;
        const miniSave = sum(mini, Math.min(rest, mini.length));
        best = Math.max(best, Math.round(groupSave + discSave + miniSave));
      }
    }
  }
  return best;
}

module.exports = { bestOffer, inSeason };
