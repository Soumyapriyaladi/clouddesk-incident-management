
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');

// Verify JWT and protect private routes
exports.protect = async (req, res, next) => {
  try {
    const authorization = req.headers.authorization;

    // Check Authorization header
    if (!authorization || !authorization.startsWith('Bearer ')) {
      return res.status(401).json({
        error: {
          message: 'Not authorized, no token provided'
        }
      });
    }

    const token = authorization.slice(7).trim();

    if (!token) {
      return res.status(401).json({
        error: {
          message: 'Not authorized, no token provided'
        }
      });
    }

    // Verify JWT signature and expiration
    let decoded;

    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET, {
        algorithms: ['HS256']
      });
    } catch (err) {
      return res.status(401).json({
        error: {
          message: 'Not authorized, token invalid or expired'
        }
      });
    }

    // Validate user ID
    if (
      !decoded ||
      typeof decoded.id !== 'string' ||
      !mongoose.isObjectIdOrHexString(decoded.id)
    ) {
      return res.status(401).json({
        error: {
          message: 'Invalid authentication token'
        }
      });
    }

    // Verify that the user still exists
    const user = await User.findById(decoded.id)
      .select('name email role');

    if (!user) {
      return res.status(401).json({
        error: {
          message: 'User belonging to this token no longer exists'
        }
      });
    }

    // Attach authenticated user to request
    req.user = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    };

    next();

  } catch (err) {
    next(err);
  }
};

// Role-based access control
exports.restrictTo = (...roles) => {
  return (req, res, next) => {

    if (!req.user) {
      return res.status(401).json({
        error: {
          message: 'Authentication required'
        }
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: {
          message: 'You do not have permission to perform this action'
        }
      });
    }

    next();
  };
};
