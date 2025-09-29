const { Schema, model } = require('mongoose');
const CandleSchema = new Schema({
  symbol: { type: String, index: true },
  interval: { type: String, index: true },
  time: { type: Number, index: true },
  open: Number, high: Number, low: Number, close: Number, volume: Number,
  market: { type: String, enum: ['spot','futures'], index: true },
}, { timestamps: false, versionKey: false });
CandleSchema.index({ symbol:1, interval:1, time:1, market:1 }, { unique: true });
module.exports = model('Candle', CandleSchema);
