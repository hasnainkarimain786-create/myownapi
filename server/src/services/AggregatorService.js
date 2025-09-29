const Candle = require('../models/Candle');
const Snapshot = require('../models/Snapshot');
const { normalizeDepthToBinance } = require('../utils/normalize');
const { SUPPORTED } = require('../utils/symbols');
const EventEmitter = require('events');
const BybitAdapter = require('./adapters/BybitAdapter');
const OkxAdapter = require('./adapters/OkxAdapter');
const MexcAdapter = require('./adapters/MexcAdapter');
const { INTERVALS } = require('../config');

class AggregatorService extends EventEmitter {
  constructor() {
    super();
    this.adapters = { bybit: new BybitAdapter(), okx: new OkxAdapter(), mexc: new MexcAdapter() };
    this.active = 'bybit';
    this.depthCache = { spot: new Map(), futures: new Map() };
    this.liveCandles = {}; // key = symbol_market_interval
    this.manipulation = { enabled:false, mode:'scale', factor:1.0, spike:{ percent:0, durationMs:0 }, expiresAt:0 };
  }

  async init() {
    await Promise.all([ this.adapters.bybit.connect(), this.adapters.okx.connect(), this.adapters.mexc.connect() ]);

    this.adapters.bybit.on('ticker', async ({ symbol, market, price }) => {
      await Snapshot.findOneAndUpdate({ symbol, market }, { price, lastUpdate: Date.now() }, { upsert: true });
      const outPrice = this._applyManipulationToPrice(symbol, market, price);
      this._updateCandle(symbol, market, outPrice, 0);
      this.emit('price', { symbol, market, price: outPrice });
    });

    this.adapters.bybit.on('depth', ({ symbol, market, depth }) => {
      const cache = this.depthCache[market];
      cache.set(symbol, depth);
      const d = this._applyManipulationToDepth(symbol, market, depth);
      this.emit('depth', { symbol, market, depth: d });
    });

    this.adapters.bybit.on('trade', ({ symbol, market, trade }) => {
      const mprice = this._applyManipulationToPrice(symbol, market, trade.price);
      const mtrade = { ...trade, price: mprice };
      this._updateCandle(symbol, market, mprice, trade.qty || 0);
      this.emit('trade', { symbol, market, trade: mtrade });
    });

    setInterval(() => this._healthCheck(), 5000);
    setInterval(() => this._maybeClearManipulation(), 1000);
  }

  _maybeClearManipulation() {
    if (this.manipulation.expiresAt && Date.now() >= this.manipulation.expiresAt) {
      this.manipulation.enabled = false;
      this.manipulation.expiresAt = 0;
      this.emit('manipulation:changed', { ...this.manipulation });
    }
  }

  _healthCheck() {
    const act = this.adapters[this.active];
    if (!act.isHealthy()) {
      if (this.active === 'bybit' && this.adapters.okx.isHealthy()) this.active = 'okx';
      else if (this.active !== 'mexc' && this.adapters.mexc.isHealthy()) this.active = 'mexc';
      else if (this.adapters.bybit.isHealthy()) this.active = 'bybit';
      console.warn('⚠️ Active provider switched to:', this.active);
    }
  }

  _applyManipulationToPrice(symbol, market, price) {
    if (!this.manipulation.enabled) return price;
    if (this.manipulation.mode === 'spike') {
      const p = this.manipulation.spike.percent || 0;
      return price * (1 + p/100);
    }
    return price * (this.manipulation.factor || 1.0);
  }

  _applyManipulationToDepth(symbol, market, depth) {
    if (!this.manipulation.enabled) return depth;
    const bids = depth.bids.map(([p,q])=> { const mp = this._applyManipulationToPrice(symbol, market, Number(p)); return [mp, q]; });
    const asks = depth.asks.map(([p,q])=> { const mp = this._applyManipulationToPrice(symbol, market, Number(p)); return [mp, q]; });
    return { bids, asks, lastUpdateId: depth.lastUpdateId };
  }

  _intervalToSeconds(interval) {
    const map = { '1m':60,'5m':300,'15m':900,'30m':1800,'1h':3600,'2h':7200,'4h':14400,'1d':86400 };
    return map[interval] || 60;
  }

  _updateCandle(symbol, market, price, volume=0) {
    const now = Math.floor(Date.now()/1000);
    for (const interval of INTERVALS) {
      const secs = this._intervalToSeconds(interval);
      const start = Math.floor(now / secs) * secs;
      const key = `${symbol}_${market}_${interval}`;
      let candle = this.liveCandles[key];
      if (!candle || candle.time < start) {
        if (candle) {
          Candle.updateOne({ symbol, interval, time: candle.time, market }, { $set: { ...candle, symbol, interval, market } }, { upsert: true }).catch(()=>{});
        }
        candle = { time: start, open: price, high: price, low: price, close: price, volume: volume || 0 };
        this.liveCandles[key] = candle;
        this.emit('kline', { symbol, market, interval, candle });
      } else {
        candle.close = price;
        if (price > candle.high) candle.high = price;
        if (price < candle.low) candle.low = price;
        candle.volume += volume || 0;
        this.liveCandles[key] = candle;
        this.emit('kline', { symbol, market, interval, candle });
      }
    }
  }

  async getSpotTicker(symbol) {
    const snap = await Snapshot.findOne({ symbol, market:'spot' }).lean();
    let p = snap?.price ?? null;
    if (p != null) p = this._applyManipulationToPrice(symbol,'spot',p);
    return p;
  }
  async getFuturesTicker(symbol) {
    const snap = await Snapshot.findOne({ symbol, market:'futures' }).lean();
    let p = snap?.price ?? null;
    if (p != null) p = this._applyManipulationToPrice(symbol,'futures',p);
    return p;
  }

  async getKlines(symbol, interval, market='spot', limit=500) {
    const rows = await this.adapters[this.active].getKlines(symbol, interval, market, limit);
    if (Array.isArray(rows) && rows.length) {
      const docs = rows.map(r=>({ symbol, interval, time: r.time, open: r.open, high: r.high, low: r.low, close: r.close, volume: r.volume, market }));
      const ops = docs.map(d=>({ updateOne: { filter: { symbol: d.symbol, interval: d.interval, time: d.time, market: d.market }, update: { $set: d }, upsert: true } }));
      await Candle.bulkWrite(ops, { ordered: false }).catch(()=>{});
    }
    return rows;
  }

  async getDepth(symbol, market='spot', limit=50) {
    const cache = this.depthCache[market].get(symbol);
    const depth = cache ? cache : await this.adapters[this.active].getDepth(symbol, market, limit);
    const d = this._applyManipulationToDepth(symbol, market, depth);
    return d;
  }

  setManipulation({ enabled, mode, factor, spikePercent, durationMs }) {
    if (typeof enabled === 'boolean') this.manipulation.enabled = enabled;
    if (mode) this.manipulation.mode = mode;
    if (typeof factor === 'number') this.manipulation.factor = factor;
    if (typeof spikePercent === 'number') this.manipulation.spike.percent = spikePercent;
    if (durationMs && durationMs > 0) {
      this.manipulation.expiresAt = Date.now() + durationMs;
      this.manipulation.enabled = true;
    } else if (durationMs === 0) {
      this.manipulation.expiresAt = 0;
    }
    this.emit('manipulation:changed', { ...this.manipulation });
    return this.manipulation;
  }

  getManipulation() { return { ...this.manipulation }; }

  _adapter(){ return this.adapters[this.active]; }
}

module.exports = new AggregatorService();
