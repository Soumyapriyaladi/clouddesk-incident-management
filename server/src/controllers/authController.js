
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Generate JWT token
const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
      algorithm: 'HS256'
    }
  );
};

// Safe user response
const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role
});

// POST /api/auth/register
exports.register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};

    // Validate input types
    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string'
    ) {
      return res.status(400).json({
        error: { message: 'Name, email and password are required' }
      });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    // Validate name
    if (cleanName.length < 2 || cleanName.length > 100) {
      return res.status(400).json({
        error: { message: 'Name must contain 2 to 100 characters' }
      });
    }

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(cleanEmail) || cleanEmail.length > 254) {
      return res.status(400).json({
        error: { message: 'Please enter a valid email address' }
      });
    }

    // Validate password
    if (
      password.length < 8 ||
      Buffer.byteLength(password, 'utf8') > 72
    ) {
      return res.status(400).json({
        error: {
          message: 'Password must contain at least 8 characters and not exceed 72 bytes'
        }
      });
    }

    // Check duplicate email
    const existingUser = await User.findOne({
      email: cleanEmail
    });

    if (existingUser) {
      return res.status(409).json({
        error: { message: 'Email already registered' }
      });
    }

    // Public registration always creates employees
    const user = await User.create({
      name: cleanName,
      email: cleanEmail,
      password,
      role: 'employee'
    });

    res.status(201).json({
      message: 'User registered successfully',
      token: generateToken(user),
      user: formatUser(user)
    });

  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        error: { message: 'Email already registered' }
      });
    }

    next(err);
  }
};

// POST /api/auth/login
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      !password ||
      Buffer.byteLength(password, 'utf8') > 72
    ) {
      return res.status(400).json({
        error: { message: 'Valid email and password are required' }
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    }).select('+password');

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        error: { message: 'Invalid email or password' }
      });
    }

    res.status(200).json({
      message: 'Login successful',
      token: generateToken(user),
      user: formatUser(user)
    });

  } catch (err) {
    next(err);
  }
};

// GET /api/auth/me
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        error: { message: 'User not found' }
      });
    }

    res.status(200).json({
      message: 'Authenticated user retrieved',
      user: formatUser(user)
    });

  } catch (err) {
    next(err);
  }
};
