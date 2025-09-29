require('dotenv').config();
module.exports = {
  PORT: process.env.PORT || 3001,
  MONGODB_URI: process.env.MONGODB_URI,
  ENABLE_SPOT: process.env.ENABLE_SPOT !== 'false',
  ENABLE_FUTURES: process.env.ENABLE_FUTURES !== 'false',
  INTERVALS: (process.env.INTERVALS || '1m,5m,15m,30m,1h,2h,4h,1d').split(','),
};
