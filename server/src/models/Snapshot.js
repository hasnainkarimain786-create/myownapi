const { Schema, model } = require('mongoose');
const SnapshotSchema = new Schema({
  symbol: { type: String, index: true },
  market: { type: String, enum: ['spot','futures'], index: true },
  price: Number,
  lastUpdate: Number,
  bid: Number,
  ask: Number,
}, { timestamps: true, versionKey: false });
SnapshotSchema.index({ symbol:1, market:1 }, { unique: true });
module.exports = model('Snapshot', SnapshotSchema);
