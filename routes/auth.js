const express = require('express');
const { signup, login } = require('../controllers/authController');
const User = require('../models/User');

const router = express.Router();

router.post('/signup', signup);
router.post('/login', login);

// One-time route to create the admin account
// Hit POST /api/auth/create-admin once, then you can remove this route
router.post('/create-admin', async (req, res) => {
  try {
    const existing = await User.findOne({ role: 'admin' });
    if (existing) return res.status(400).json({ message: 'Admin already exists' });

    const admin = await User.create({
      name: 'Admin',
      email: 'admin@admin.com',
      password: 'admin123',
      role: 'admin',
    });

    res.json({ message: 'Admin created', email: admin.email, password: 'admin123' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;