
const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const incidentRoutes = require('./routes/incidentRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const userRoutes = require('./routes/userRoutes');


const app = express();

// CORS configuration (supports comma-separated origins for deployment)
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true
}));

// Body parsing middleware
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({
  extended: true,
  limit: '1mb'
}));

// Health check API
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString()
  });
});

// Authentication routes
app.use('/api/auth', authRoutes);
app.use('/api/incidents', incidentRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/users', userRoutes);

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    error: {
      message: 'Route not found'
    }
  });
});

// Central error handling middleware
app.use((err, req, res, next) => {

  if (res.headersSent) {
    return next(err);
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    return res.status(409).json({
      error: {
        message: 'Duplicate record already exists'
      }
    });
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: {
        message: 'Invalid input data'
      }
    });
  }

  // Mongoose invalid ID error
  if (err.name === 'CastError') {
    return res.status(400).json({
      error: {
        message: 'Invalid resource ID'
      }
    });
  }

  // Determine HTTP status code
  const candidate = err.status || err.statusCode;

  const status = Number.isInteger(candidate) &&
    candidate >= 400 && candidate <= 599
      ? candidate
      : 500;

  // Hide internal server error details
  if (status >= 500) {
    console.error('Server error:', err.name);

    return res.status(status).json({
      error: {
        message: 'Internal server error'
      }
    });
  }

  res.status(status).json({
    error: {
      message: err.message || 'Request failed'
    }
  });
});

module.exports = app;
