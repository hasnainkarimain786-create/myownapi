const mongoose = require('mongoose');
const { MONGODB_URI } = require('./config');
async function connectDB() {
  if (!MONGODB_URI) throw new Error('MONGODB_URI is required');
  await mongoose.connect(MONGODB_URI, { dbName: 'bybit_aggregator_final' });
  console.log('✅ MongoDB connected');
}
module.exports = { connectDB };
