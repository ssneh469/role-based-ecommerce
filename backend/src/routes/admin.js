const router = require('express').Router();
const User = require('../models/User');
const Order = require('../models/Order');
const { authenticate, authorize } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
router.use(authenticate, authorize('admin'));
router.get('/users', asyncHandler(async (req, res) => {
  const users = (await User.find().select('_id name email role createdAt').sort({ createdAt: -1 })).map((user) => ({ id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt }));
  res.json({ users });
}));
router.patch('/users/:id/role', asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!['user', 'sales', 'admin'].includes(role)) return res.status(400).json({ message: 'role must be user, sales, or admin' });
  if (req.params.id === req.user.id && role !== 'admin') return res.status(400).json({ message: 'You cannot remove your own admin role' });
  const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true, runValidators: true }).select('_id name email role');
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ user });
}));
router.get('/orders', asyncHandler(async (req, res) => res.json({ orders: await Order.find().sort({ createdAt: -1 }) })));
router.get('/stats', asyncHandler(async (req, res) => {
  const [result] = await Order.aggregate([{ $group: { _id: null, totalRevenue: { $sum: '$totalAmount' }, totalOrders: { $sum: 1 } } }]);
  res.json({ totalRevenue: result?.totalRevenue || 0, totalOrders: result?.totalOrders || 0 });
}));
module.exports = router;
