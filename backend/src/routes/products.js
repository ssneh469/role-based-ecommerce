const router = require('express').Router();
const multer = require('multer');
const Product = require('../models/Product');
const { authenticate, authorize } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const { uploadImage, deleteImage } = require('../utils/uploadImage');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (req, file, cb) => {
  if (!file.mimetype.startsWith('image/')) return cb(new Error('Only image uploads are supported'));
  cb(null, true);
} });
const canManage = [authenticate, authorize('sales', 'admin')];

router.get('/', asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.keyword) filter.$or = [
    { title: { $regex: String(req.query.keyword).slice(0, 100), $options: 'i' } },
    { description: { $regex: String(req.query.keyword).slice(0, 100), $options: 'i' } }
  ];
  if (req.query.category) filter.category = req.query.category;
  if (req.query.minPrice !== undefined || req.query.maxPrice !== undefined) {
    filter.price = {};
    if (req.query.minPrice !== undefined) filter.price.$gte = Number(req.query.minPrice);
    if (req.query.maxPrice !== undefined) filter.price.$lte = Number(req.query.maxPrice);
    if (Object.values(filter.price).some(Number.isNaN)) return res.status(400).json({ message: 'Price filters must be numbers' });
  }
  const products = await Product.find(filter).populate('sellerId', 'name').sort({ createdAt: -1 }).limit(100);
  res.json({ products });
}));
router.get('/:id', asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found' });
  await product.populate('sellerId', 'name');
  res.json({ product });
}));
router.post('/', ...canManage, upload.single('image'), asyncHandler(async (req, res) => {
  const { title, description, price, category } = req.body;
  if (!title || !description || price === undefined || !category) return res.status(400).json({ message: 'title, description, price, and category are required' });
  let image = {};
  if (req.file) image = await uploadImage(req.file.buffer);
  const product = await Product.create({ title, description, price: Number(price), category, ...image, sellerId: req.user.id });
  res.status(201).json({ product });
}));
router.put('/:id', ...canManage, upload.single('image'), asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found' });
  if (req.user.role !== 'admin' && String(product.sellerId) !== req.user.id) return res.status(403).json({ message: 'You can only manage your own products' });
  for (const key of ['title', 'description', 'category']) if (req.body[key] !== undefined) product[key] = req.body[key];
  if (req.body.price !== undefined) product.price = Number(req.body.price);
  if (req.file) {
    const previousId = product.imagePublicId;
    const image = await uploadImage(req.file.buffer);
    product.imageUrl = image.imageUrl;
    product.imagePublicId = image.imagePublicId;
    if (previousId) await deleteImage(previousId).catch(console.error);
  }
  await product.save();
  res.json({ product });
}));
router.delete('/:id', ...canManage, asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found' });
  if (req.user.role !== 'admin' && String(product.sellerId) !== req.user.id) return res.status(403).json({ message: 'You can only manage your own products' });
  await product.deleteOne();
  if (product.imagePublicId) await deleteImage(product.imagePublicId).catch(console.error);
  res.json({ message: 'Product deleted' });
}));
module.exports = router;
