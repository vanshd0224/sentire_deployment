const express = require('express');
const mongoose = require('mongoose');
const { z } = require('zod');
const router = express.Router();
const logger = require('../utils/logger');
const srCheckout = require('../services/shiprocketCheckout');
const ShiprocketOrder = require('../models/ShiprocketOrder');
const { resolveVariantId, ENGRAVING_FEE_VARIANT_ID } = require('./checkout');
const rateLimit = require('express-rate-limit');
const srOrders = require('../services/shiprocketOrders');
const srShipping = require('../services/shiprocketShipping');
const { bagDiscount } = require('../services/bagCoupons');
const partners = require('../services/partners');
const { saveCustomerFromOrder } = require('../services/customers');
const { sessionTokenFor } = require('./auth/phoneAuth');

const SITE_URL = (process.env.FRONTEND_URL || 'https://sentirebypc.com').replace(/\/+$/, '');

const tokenSchema = z.object({
  items: z
    .array(
      z.object({
        variantId: z.string().regex(/^\d{6,20}$/).optional(),
        productId: z.string().optional(),
        id: z.string().optional(),
        name: z.string().optional(),
        size: z.union([z.number(), z.string()]).optional(),
        quantity: z.number().int().min(1).max(20).optional(),
        isPersonalised: z.boolean().optional(),
        engravingText: z.string().max(40).optional(),
        engravingDate: z.string().max(20).optional(),
        bundleSize: z.number().int().min(2).max(4).optional(), // Build-Your-Own-Bundle bottle
      }),
    )
    .min(1)
    .max(30),
  couponCode: z.string().max(40).optional(),
  discountChoice: z.string().max(40).optional(), // "offer" or a coupon code, picked in the bag
  ref: z.string().max(40).optional(), // influencer partner link the customer came from
  utm: z.string().max(300).optional(),
});

// POST /api/shiprocket/checkout-token
// The bag, as the site knows it -> a Shiprocket Checkout session token.
router.post('/checkout-token', async (req, res) => {
  const parsed = tokenSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ ok: false, error: 'Invalid cart' });
  if (!srCheckout.isConfigured()) return res.status(503).json({ ok: false, error: 'Checkout unavailable' });

  const { items, utm, ref } = parsed.data;
  // an influencer partner gets the order: their coupon, else their link
  const partner = await partners.partnerFor({ couponCode: parsed.data.couponCode, ref }).catch(() => null);
  // came by a partner link without a coupon in the bag: their coupon applies
  const couponCode = parsed.data.couponCode || (partner ? partner.code : undefined);
  // one line per variant; engraving is its own paid line, like the Shopify cart
  const lines = new Map();
  const engravings = [];
  let engravingCount = 0;
  for (const item of items) {
    const vid = String(resolveVariantId(item));
    const qty = item.quantity || 1;
    lines.set(vid, (lines.get(vid) || 0) + qty);
    if (item.isPersonalised || item.engravingText) {
      engravingCount += qty;
      engravings.push(
        [item.name || item.productId, item.engravingText && `"${item.engravingText}"`, item.engravingDate]
          .filter(Boolean)
          .join(' · ') + ` × ${qty}`, // how many of that scent get this name
      );
    }
  }
  if (engravingCount) {
    const fee = String(ENGRAVING_FEE_VARIANT_ID);
    lines.set(fee, (lines.get(fee) || 0) + engravingCount);
  }

  const customAttributes = {};
  if (engravings.length) customAttributes.engraving = engravings.join(' | ');
  if (couponCode) customAttributes.requested_coupon = couponCode;
  if (utm) customAttributes.utm = utm;
  if (partner) customAttributes.affiliate = partner.code;

  try {
    const cartItems = [...lines].map(([variant_id, quantity]) => ({ variant_id, quantity }));
    const session = await srCheckout.createCheckoutToken({
      items: cartItems,
      customAttributes,
      redirectUrl: `${SITE_URL}/order-success`,
      cartDiscount: await bagDiscount(
        couponCode,
        cartItems,
        items
          .filter((i) => i.bundleSize)
          .map((i) => ({ variant_id: String(resolveVariantId(i)), quantity: i.quantity || 1, bundleSize: i.bundleSize })),
        parsed.data.discountChoice,
      ),
    });
    if (!session.token) throw new Error('No token returned');
    return res.status(200).json({ ok: true, token: session.token, orderId: session.order_id });
  } catch (error) {
    logger.error('Shiprocket checkout token failed', { message: error.message });
    return res.status(error.status || 502).json({ ok: false, error: 'Could not start checkout' });
  }
});

// Save (or update) an order from Shiprocket's data. Safe to repeat.
async function recordOrder(o) {
  if (!o?.order_id || mongoose.connection.readyState !== 1) return;
  // credit an influencer partner, if the order came through one
  await partners.recordOrder(o).catch((e) => logger.warn('Partner order not recorded', { message: e.message }));
  // the customer's name / verified phone, for their profile and My Orders
  if (String(o.status || '').toUpperCase() === 'SUCCESS') {
    await saveCustomerFromOrder(o).catch((e) => logger.warn('Customer not saved', { message: e.message }));
  }
  await ShiprocketOrder.findOneAndUpdate(
    { orderId: String(o.order_id) },
    {
      $set: {
        status: o.status,
        paymentType: o.payment_type,
        paymentStatus: o.payment_status,
        phone: o.phone || o.shipping_address?.phone,
        email: o.email || o.shipping_address?.email,
        items: (o.cart_data?.items || []).map((i) => ({ variantId: String(i.variant_id), quantity: i.quantity })),
        totalAmount: o.total_amount_payable ?? o.total_amount ?? undefined,
        customAttributes: o.cart_data?.custom_attributes,
        payload: o,
      },
      $inc: { webhookCount: 1 },
    },
    { upsert: true, new: true },
  );
}

// POST /api/shiprocket/order-webhook
// Shiprocket reports an order here once it's placed (possibly more than
// once). It must answer 200; the record is keyed on the order id, so a
// repeat just updates it.
router.post('/order-webhook', async (req, res) => {
  const orderId = String(req.body?.order_id || '');
  logger.info('Shiprocket order webhook', { orderId, status: req.body?.status });
  // Shiprocket doesn't sign these, so the body only tells us which order
  // changed: what we keep is read back from Shiprocket itself.
  if (/^[a-f0-9]{24}$/i.test(orderId) && srCheckout.isConfigured()) {
    try {
      await recordOrder(await srCheckout.getOrderDetails(orderId));
    } catch (error) {
      logger.error('Shiprocket order webhook save failed', { message: error.message, orderId });
    }
  }
  return res.status(200).json({ ok: true });
});

// GET /api/shiprocket/order-status/:orderId
// For the success page: the order's real state, straight from Shiprocket
// (not trusted from the redirect's query string). Only what the page needs.
router.get('/order-status/:orderId', async (req, res) => {
  const orderId = String(req.params.orderId || '');
  if (!/^[a-f0-9]{12,40}$/i.test(orderId)) return res.status(400).json({ ok: false, error: 'Invalid order id' });
  try {
    const o = await srCheckout.getOrderDetails(orderId);
    recordOrder(o).catch(() => {});
    return res.status(200).json({
      ok: true,
      number: srOrders.orderNumber(o),
      status: o?.status,
      paymentType: o?.payment_type,
      paymentStatus: o?.payment_status,
      edd: o?.edd,
      totalAmount: o?.total_amount_payable ?? null,
      firstName: o?.shipping_address?.first_name,
      items: (o?.cart_data?.items || []).map((i) => ({ variantId: String(i.variant_id), quantity: i.quantity })),
    });
  } catch (error) {
    return res.status(error.status || 502).json({ ok: false, error: 'Could not fetch order' });
  }
});

// Order tracking needs the order number and the phone it was placed with,
// so this keeps guessing slow (per visitor; Cloud Run sets X-Forwarded-For).
const trackLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false, trustProxy: false },
  keyGenerator: (req) => String(req.headers['x-forwarded-for'] || req.ip || '').split(',')[0].trim(),
  handler: (req, res) =>
    res.status(429).json({ ok: false, error: 'Too many attempts. Please try again in a few minutes.' }),
});

const trackSchema = z.object({
  order: z.string().trim().min(4).max(40),
  phone: z.string().trim().min(10).max(16),
});

// POST /api/shiprocket/track  { order, phone }
// The real state of an order: what Shiprocket Checkout recorded, plus the
// courier's tracking once it has shipped. Both fields must match the order;
// otherwise it's "not found" (whether or not the order exists).
router.post('/track', trackLimiter, async (req, res) => {
  const parsed = trackSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ ok: false, error: 'Enter your order number and phone number.' });
  if (!srCheckout.isConfigured()) return res.status(503).json({ ok: false, error: 'Tracking is unavailable right now.' });

  try {
    const o = await srOrders.findOrder(parsed.data.order, parsed.data.phone);
    if (!o) {
      return res.status(404).json({
        ok: false,
        error: "We couldn't find an order with that number and phone. Please check both and try again.",
      });
    }
    const shipment = await srShipping.trackOrder([o.order_id, o.fastrr_order_id]);
    return res.status(200).json({
      ok: true,
      order: {
        orderId: o.order_id,
        number: srOrders.orderNumber(o),
        placedAt: o.order_created_date || null,
        status: o.status,
        paymentType: o.payment_type,
        paymentStatus: o.payment_status,
        edd: o.edd || null,
        firstName: o.shipping_address?.first_name || null,
        city: o.shipping_address?.city || null,
        total: o.total_amount_payable ?? null,
        items: (o.cart_data?.items || []).map((i) => ({
          variantId: String(i.variant_id),
          quantity: i.quantity,
          price: i.price ?? null,
        })),
      },
      shipment,
    });
  } catch (error) {
    logger.error('Shiprocket track failed', { message: error.message });
    return res.status(502).json({ ok: false, error: 'Tracking is unavailable right now. Please try again shortly.' });
  }
});

const claimLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false, trustProxy: false },
  keyGenerator: (req) => String(req.headers['x-forwarded-for'] || req.ip || '').split(',')[0].trim(),
  handler: (req, res) => res.status(429).json({ ok: false, error: 'Too many attempts.' }),
});

// POST /api/shiprocket/claim-order { orderId }
// Back on the site after ordering: log the buyer in with the mobile number
// Shiprocket verified (its checkout OTP), so there's no second OTP of ours.
// Only for a successful order, and only once per order — the order id only
// reaches the buyer's browser, in Shiprocket's redirect to /order-success.
router.post('/claim-order', claimLimiter, async (req, res) => {
  const orderId = String(req.body?.orderId || '');
  if (!/^[a-f0-9]{24}$/i.test(orderId)) return res.status(400).json({ ok: false, error: 'Invalid order.' });
  if (!srCheckout.isConfigured() || mongoose.connection.readyState !== 1) {
    return res.status(503).json({ ok: false, error: 'Unavailable right now.' });
  }
  try {
    const o = await srCheckout.getOrderDetails(orderId);
    if (String(o?.status || '').toUpperCase() !== 'SUCCESS') {
      return res.status(409).json({ ok: false, error: 'Order not completed.' });
    }
    // once per order: make sure the order's row exists, then stamp it only
    // if it isn't stamped yet (atomic on one document — a second claim
    // modifies nothing and is refused)
    try {
      await ShiprocketOrder.updateOne({ orderId }, { $setOnInsert: { orderId } }, { upsert: true });
    } catch (e) {
      if (e?.code !== 11000) throw e; // created by a parallel request — fine
    }
    const stamp = await ShiprocketOrder.updateOne(
      { orderId, sessionIssuedAt: { $exists: false } },
      { $set: { sessionIssuedAt: new Date() } },
    );
    if (stamp.modifiedCount !== 1) return res.status(409).json({ ok: false, error: 'Already used.' });
    await recordOrder(o).catch(() => {});
    const customer = await saveCustomerFromOrder(o);
    if (!customer) return res.status(422).json({ ok: false, error: 'No phone on the order.' });
    return res.json({
      ok: true,
      token: sessionTokenFor(customer.phone),
      phone: customer.phone,
      name: customer.name,
      email: customer.email,
    });
  } catch (error) {
    logger.error('Claim order failed', { message: error.message });
    return res.status(502).json({ ok: false, error: 'Please try again.' });
  }
});

module.exports = router;
