const router = require('express').Router();
const Wishlist = require('../models/Wishlist');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { authenticate } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
router.use(authenticate);

router.get('/wishlist', asyncHandler(async (req, res) => res.json({ items: await Wishlist.find({ userId: req.user.id }).populate('productId') })));
router.post('/wishlist/:productId', asyncHandler(async (req, res) => {
  if (!(await Product.exists({ _id: req.params.productId }))) return res.status(404).json({ message: 'Product not found' });
  const item = await Wishlist.findOneAndUpdate({ userId: req.user.id, productId: req.params.productId }, { $setOnInsert: { userId: req.user.id, productId: req.params.productId } }, { upsert: true, new: true });
  res.status(201).json({ item });
}));
router.delete('/wishlist/:productId', asyncHandler(async (req, res) => {
  await Wishlist.deleteOne({ userId: req.user.id, productId: req.params.productId });
  res.json({ message: 'Wishlist item removed' });
}));
router.get('/cart', asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ userId: req.user.id }).populate('items.productId');
  res.json({ cart: cart || { userId: req.user.id, items: [] } });
}));
router.post('/cart/items', asyncHandler(async (req, res) => {
  const { productId, quantity = 1 } = req.body;
  const count = Number(quantity);
  if (!Number.isInteger(count) || count < 1) return res.status(400).json({ message: 'quantity must be a positive integer' });
  if (!(await Product.exists({ _id: productId }))) return res.status(404).json({ message: 'Product not found' });
  const cart = await Cart.findOneAndUpdate({ userId: req.user.id, 'items.productId': productId }, { $inc: { 'items.$.quantity': count } }, { new: true });
  if (cart) return res.json({ cart });
  const updated = await Cart.findOneAndUpdate({ userId: req.user.id }, { $push: { items: { productId, quantity: count } } }, { new: true, upsert: true, setDefaultsOnInsert: true });
  res.status(201).json({ cart: updated });
}));
router.patch('/cart/items/:productId', asyncHandler(async (req, res) => {
  const quantity = Number(req.body.quantity);
  if (!Number.isInteger(quantity) || quantity < 1) return res.status(400).json({ message: 'quantity must be a positive integer' });
  const cart = await Cart.findOneAndUpdate({ userId: req.user.id, 'items.productId': req.params.productId }, { $set: { 'items.$.quantity': quantity } }, { new: true });
  if (!cart) return res.status(404).json({ message: 'Cart item not found' });
  res.json({ cart });
}));
router.delete('/cart/items/:productId', asyncHandler(async (req, res) => {
  const cart = await Cart.findOneAndUpdate({ userId: req.user.id }, { $pull: { items: { productId: req.params.productId } } }, { new: true });
  res.json({ cart: cart || { userId: req.user.id, items: [] } });
}));
router.delete('/cart', asyncHandler(async (req, res) => {
  const cart = await Cart.findOneAndUpdate({ userId: req.user.id }, { $set: { items: [] } }, { new: true, upsert: true, setDefaultsOnInsert: true });
  res.json({ cart });
}));
module.exports = router;
