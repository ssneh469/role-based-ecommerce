const router = require('express').Router();
const Order = require('../models/Order');
const { authenticate, authorize } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
router.use(authenticate);
router.get('/', asyncHandler(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : req.user.role === 'sales' ? { 'items.sellerId': req.user.id } : { userId: req.user.id };
  const orders = await Order.find(filter).sort({ createdAt: -1 });
  res.json({ orders });
}));
router.get('/admin/stats', authorize('admin'), asyncHandler(async (req, res) => {
  const [result] = await Order.aggregate([{ $group: { _id: null, totalRevenue: { $sum: '$totalAmount' }, totalOrders: { $sum: 1 } } }]);
  res.json({ totalRevenue: result?.totalRevenue || 0, totalOrders: result?.totalOrders || 0 });
}));
module.exports = router;
