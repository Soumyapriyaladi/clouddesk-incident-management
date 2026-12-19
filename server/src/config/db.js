// src/config/db.js
const mongoose = require('mongoose');

const connectDB = async () => {
  // Validate MONGO_URI before attempting connection
  if (!process.env.MONGO_URI) {
    throw new Error('❌ MONGO_URI environment variable is missing!');
  }

  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`📍 MongoDB connected: ${conn.connection.host}`);
    return Promise.resolve(); // resolve so server.js can proceed
  } catch (err) {
    console.error('❌ MongoDB connection error:', err);
    return Promise.reject(err); // reject so server.js exits
  }
};

module.exports = connectDB;
