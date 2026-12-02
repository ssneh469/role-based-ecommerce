require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDatabase = require('../config/db');
const mongoose = require('mongoose');
const User = require('../models/User');
const Product = require('../models/Product');

async function run() {
  await connectDatabase();
  const accounts = [
    { name: 'Platform Admin', email: 'admin@example.com', role: 'admin', password: process.env.SEED_ADMIN_PASSWORD || 'Admin123!' },
    { name: 'Sales Person', email: 'sales@example.com', role: 'sales', password: process.env.SEED_SALES_PASSWORD || 'Sales123!' },
    { name: 'Test User', email: 'user@example.com', role: 'user', password: process.env.SEED_USER_PASSWORD || 'User123!' }
  ];
  const users = {};
  for (const account of accounts) {
    const passwordHash = await bcrypt.hash(account.password, 12);
    users[account.role] = await User.findOneAndUpdate({ email: account.email }, { $set: { name: account.name, role: account.role, passwordHash } }, { upsert: true, new: true, runValidators: true });
  }
  const samples = [
    ['Everyday Backpack', 'Durable backpack for daily use.', 49.99, 'Accessories'],
    ['Desk Lamp', 'Adjustable warm light desk lamp.', 34.5, 'Home'],
    ['Wireless Headphones', 'Over-ear headphones with clear sound.', 89, 'Electronics']
  ];
  for (const [title, description, price, category] of samples) {
    await Product.findOneAndUpdate({ title }, { $setOnInsert: { title, description, price, category, sellerId: users.sales._id } }, { upsert: true, new: true });
  }
  console.log('Seed complete. Accounts: admin@example.com, sales@example.com, user@example.com');
  console.log('Set SEED_*_PASSWORD before running seed to choose account passwords.');
}

run().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => mongoose.disconnect());
