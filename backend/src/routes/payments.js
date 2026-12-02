const router = require('express').Router();
const crypto = require('crypto');
const { authenticate } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const getRazorpay = require('../utils/razorpay');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Checkout = require('../models/Checkout');
router.use(authenticate);

async function cartSnapshot(userId) {
  const cart = await Cart.findOne({ userId });
  if (!cart?.items.length) { const e = new Error('Cart is empty'); e.status = 400; throw e; }
  const ids = cart.items.map((item) => item.productId);
  const products = await Product.find({ _id: { $in: ids } });
  const byId = new Map(products.map((product) => [String(product._id), product]));
  const items = cart.items.map((entry) => {
    const product = byId.get(String(entry.productId));
    if (!product) { const e = new Error('A product in your cart is no longer available'); e.status = 400; throw e; }
    return { productId: product._id, sellerId: product.sellerId, title: product.title, price: product.price, quantity: entry.quantity };
  });
  const totalPaise = items.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0);
  if (!Number.isSafeInteger(totalPaise) || totalPaise <= 0) { const e = new Error('Cart total is invalid'); e.status = 400; throw e; }
  return { items, totalPaise };
}

router.post('/create-order', asyncHandler(async (req, res) => {
  const snapshot = await cartSnapshot(req.user.id);
  const razorpayOrder = await getRazorpay().orders.create({ amount: snapshot.totalPaise, currency: 'INR', receipt: `user_${req.user.id}_${Date.now()}` });
  await Checkout.create({ userId: req.user.id, items: snapshot.items, amountPaise: snapshot.totalPaise, razorpayOrderId: razorpayOrder.id });
  res.status(201).json({ orderId: razorpayOrder.id, amount: razorpayOrder.amount, currency: razorpayOrder.currency, keyId: process.env.RAZORPAY_KEY_ID });
}));

router.post('/verify', asyncHandler(async (req, res) => {
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body;
  if (![orderId, paymentId, signature].every((value) => typeof value === 'string' && value.length > 0)) return res.status(400).json({ message: 'razorpay_order_id, razorpay_payment_id, and razorpay_signature are required' });
  const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(`${orderId}|${paymentId}`).digest();
  let actual;
  try { actual = Buffer.from(signature, 'hex'); } catch { actual = Buffer.alloc(0); }
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return res.status(400).json({ message: 'Invalid payment signature' });
  const existing = await Order.findOne({ razorpayOrderId: orderId });
  if (existing) {
    if (String(existing.userId) !== req.user.id || existing.razorpayPaymentId !== paymentId) return res.status(409).json({ message: 'Payment order has already been used' });
    return res.json({ order: existing });
  }
  const checkout = await Checkout.findOne({ razorpayOrderId: orderId, userId: req.user.id });
  if (!checkout) return res.status(400).json({ message: 'Checkout order not found or expired' });
  const razorpay = getRazorpay();
  const payment = await razorpay.payments.fetch(paymentId);
  const gatewayOrderId = typeof payment.order_id === 'string' ? payment.order_id : payment.order_id?.id;
  if (gatewayOrderId !== orderId || payment.status !== 'captured') return res.status(400).json({ message: 'Payment is not captured for this order' });
  const gatewayOrder = await razorpay.orders.fetch(orderId);
  if (gatewayOrder.amount !== checkout.amountPaise || gatewayOrder.currency !== 'INR') return res.status(400).json({ message: 'Payment amount does not match the checkout order' });
  const order = await Order.create({ userId: req.user.id, items: checkout.items, totalAmount: checkout.amountPaise / 100, razorpayOrderId: orderId, razorpayPaymentId: paymentId, status: 'paid' });
  await Cart.updateOne({ userId: req.user.id }, { $set: { items: [] } });
  await Checkout.deleteOne({ _id: checkout._id });
  res.status(201).json({ order });
}));
module.exports = router;
