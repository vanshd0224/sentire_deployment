const mongoose = require('mongoose');
const logger = require('../utils/logger');

// Disable command buffering globally so queries fail immediately when DB is disconnected
mongoose.set('bufferCommands', false);

let isConnected = false;

const connectDB = async () => {
  if (process.env.NODE_ENV === 'test' && !process.env.TEST_DB) {
    logger.info('Test environment detected. Operating in mock database mode.');
    return false;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri || uri.includes('localhost') || uri.includes('127.0.0.1')) {
    try {
      const conn = await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 500
      });
      isConnected = true;
      logger.info(`MongoDB Connected: ${conn.connection.host}`);
      return true;
    } catch (e) {
      logger.warn('MongoDB connection failed/offline. Database operating in degraded mock mode.');
      return false;
    }
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 15000
    });
    isConnected = true;
    logger.info(`MongoDB Connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    logger.error(`MongoDB connection error: ${error.message}`);
    // a failed first connect is never retried by mongoose: keep trying, or
    // this instance runs without a database until the next deploy
    retryLater(uri);
    return false;
  }
};

const RETRY_WAITS = [5000, 15000, 30000, 60000]; // then once a minute
let attempts = 0;
let retryTimer = null;

function retryLater(uri) {
  if (retryTimer) return;
  const wait = RETRY_WAITS[Math.min(attempts, RETRY_WAITS.length - 1)];
  attempts += 1;
  retryTimer = setTimeout(async () => {
    retryTimer = null;
    if (mongoose.connection.readyState === 1) return;
    try {
      const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
      isConnected = true;
      logger.info(`MongoDB Connected after ${attempts} retr${attempts === 1 ? 'y' : 'ies'}: ${conn.connection.host}`);
    } catch (error) {
      logger.error(`MongoDB retry ${attempts} failed: ${error.message}`);
      retryLater(uri);
    }
  }, wait);
  if (retryTimer.unref) retryTimer.unref();
}

const getIsConnected = () => isConnected;

module.exports = { connectDB, getIsConnected };
