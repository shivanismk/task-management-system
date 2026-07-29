const path = require('path');
const dns = require('dns');
const mongoose = require('mongoose');

dns.setServers(['8.8.8.8', '1.1.1.1']);

const isDatabaseReady = () => mongoose.connection.readyState === 1;

const connectDB = async () => {
  const uri = process.env.MONGO_URI;
  const maskUri = (value) => {
    if (!value) return value;
    return value.replace(/\/\/([^:]+):([^@]+)@/, '//$1:***@');
  };

  console.log('[db] connecting to MongoDB...');
  console.log('[db] MONGO_URI loaded:',uri, Boolean(uri));
  console.log('[db] connection string:', maskUri(uri));

  if (!uri) {
    console.error('[db] MONGO_URI is not defined. Check your .env file.');
    process.exit(1);
  }

  mongoose.set('strictQuery', true);

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000
    });
    console.log(`[db] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (err) {
    console.error(`[db] MongoDB connection error: ${err.message}`);
    console.warn('[db] continuing without MongoDB; API will run in degraded mode');
    return null;
  }
};

module.exports = connectDB;
module.exports.isDatabaseReady = isDatabaseReady;
