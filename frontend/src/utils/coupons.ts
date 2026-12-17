import { BACKEND_URL } from "../config/backend";

/*
 * The bag's coupons: the site's own codes plus influencer partner codes
 * (looked up on our server). The checkout server applies the same rules
 * (backend/services/bagCoupons.js) — keep the site codes in step.
 */
export type CouponRule = {
  off: number; // rupees off
  min: number; // smallest bag it works on
  pct?: number; // or a percentage off
  extra?: boolean; // goes on top of the Christmas offers (not on 3 for ₹2,999)
};

const INFLUENCER_MIN = 1000; // smallest bag for every influencer's ₹150 off (was 1249)

const SITE: Record<string, CouponRule> = {
  PC100: { off: 100, min: 999 },
  PC200: { off: 200, min: 1999 },
  TEST99: { off: 99, min: 0 },
  ANSH150: { off: 150, min: INFLUENCER_MIN },
  BHAVYA150: { off: 150, min: INFLUENCER_MIN },
  AV150: { off: 150, min: INFLUENCER_MIN },
  AV50: { off: 50, min: 499 },
  TS150: { off: 150, min: INFLUENCER_MIN },
};

const API_BASE =
  BACKEND_URL;
const PARTNER_RULES = "sentire_partner_rules";

// "pc 100" and "PC100" are the same code
export const normalize = (code?: string | null) => String(code || "").replace(/\s+/g, "").toUpperCase();

function cachedPartnerRules(): Record<string, CouponRule> {
  try {
    const all: Record<string, CouponRule> = JSON.parse(localStorage.getItem(PARTNER_RULES) || "{}") || {};
    // saved on this device before the minimum came down
    for (const r of Object.values(all)) if (r.min === 1249) r.min = INFLUENCER_MIN;
    return all;
  } catch {
    return {};
  }
}

export function rememberPartnerRule(code: string, rule: CouponRule) {
  try {
    const all = cachedPartnerRules();
    all[normalize(code)] = { off: rule.off, min: rule.min };
    localStorage.setItem(PARTNER_RULES, JSON.stringify(all));
  } catch {}
}

/** A code's rule if we already know it (site code, or a partner code seen before). */
export function couponRule(code?: string | null): CouponRule | null {
  const c = normalize(code);
  return SITE[c] || cachedPartnerRules()[c] || null;
}

/** A code's rule, asking our server about partner codes we haven't seen. */
export async function lookupCoupon(code?: string | null): Promise<CouponRule | null> {
  const c = normalize(code);
  if (!c) return null;
  if (SITE[c]) return SITE[c];
  if (!/^[A-Z0-9]{4,15}$/.test(c)) return null;
  try {
    const res = await fetch(`${API_BASE}/api/partners/code/${encodeURIComponent(c)}`);
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok) return null;
    const rule = { off: Number(data.off) || 0, min: Number(data.min) || 0 };
    rememberPartnerRule(c, rule);
    return rule;
  } catch {
    return couponRule(c);
  }
}

/** What a code takes off this subtotal (0 if it doesn't apply yet). */
export function couponDiscount(code: string | null | undefined, subtotal: number): number {
  const rule = couponRule(code);
  if (!rule || subtotal < rule.min) return 0;
  const off = rule.pct ? Math.round((subtotal * rule.pct) / 100) : rule.off;
  return Math.min(off, subtotal);
}
