const express = require('express');
const router = express.Router();
const svc = require('../services/AggregatorService');
const Candle = require('../models/Candle');
const { normalizeKlinesToBinance } = require('../utils/normalize');
const { SUPPORTED, isSupported } = require('../utils/symbols');

router.get('/api/health', (_req,res)=> res.json({ ok:true, provider: svc.active }));

router.get('/api/v3/ticker/price', async (req,res)=>{
  try{ const out=[]; for(const s of SUPPORTED){ const p = await svc.getSpotTicker(s); if(p!=null) out.push({ symbol: s, price: String(p) }); } res.json(out);}catch(e){res.status(500).json({ error: e.message });}
});

router.get('/api/v3/ticker/price/single', async (req,res)=>{
  try{ const symbol = String(req.query.symbol||''); if(!isSupported(symbol)) return res.status(400).json({ error:'Unsupported symbol' }); const p = await svc.getSpotTicker(symbol); if(p==null) return res.status(404).json({ error:'Price not available yet' }); res.json({ symbol, price: String(p) }); }catch(e){res.status(500).json({ error: e.message });}
});

router.get('/api/v3/klines', async (req,res)=>{
  try{ const symbol=String(req.query.symbol||''); const interval=String(req.query.interval||'1m'); const limit=Math.min(parseInt(req.query.limit||'500',10),1000); if(!isSupported(symbol)) return res.status(400).json({ error:'Unsupported symbol' }); const cached = await Candle.find({ symbol, interval, market:'spot' }).sort({ time:1 }).limit(limit).lean(); const rows = cached.length >= limit ? cached : await svc.getKlines(symbol, interval, 'spot', limit); res.json(normalizeKlinesToBinance(rows)); }catch(e){res.status(500).json({ error: e.message });}
});

router.get('/api/v3/depth', async (req,res)=>{
  try{ const symbol=String(req.query.symbol||''); const limit=Math.min(parseInt(req.query.limit||'50',10),5000); if(!isSupported(symbol)) return res.status(400).json({ error:'Unsupported symbol' }); const depth = await svc.getDepth(symbol,'spot',limit); res.json(depth); }catch(e){res.status(500).json({ error: e.message });}
});

router.get('/fapi/v1/ticker/price', async (req,res)=>{
  try{ const symbol=String(req.query.symbol||''); if(!isSupported(symbol)) return res.status(400).json({ error:'Unsupported symbol' }); const p = await svc.getFuturesTicker(symbol); if(p==null) return res.status(404).json({ error:'Price not available yet' }); res.json({ symbol, price: String(p) }); }catch(e){res.status(500).json({ error: e.message });}
});

router.get('/fapi/v1/klines', async (req,res)=>{
  try{ const symbol=String(req.query.symbol||''); const interval=String(req.query.interval||'1m'); const limit=Math.min(parseInt(req.query.limit||'500',10),1000); if(!isSupported(symbol)) return res.status(400).json({ error:'Unsupported symbol' }); const cached = await Candle.find({ symbol, interval, market:'futures' }).sort({ time:1 }).limit(limit).lean(); const rows = cached.length >= limit ? cached : await svc.getKlines(symbol, interval, 'futures', limit); res.json(normalizeKlinesToBinance(rows)); }catch(e){res.status(500).json({ error: e.message });}
});

router.get('/fapi/v1/depth', async (req,res)=>{
  try{ const symbol=String(req.query.symbol||''); const limit=Math.min(parseInt(req.query.limit||'50',10),5000); if(!isSupported(symbol)) return res.status(400).json({ error:'Unsupported symbol' }); const depth = await svc.getDepth(symbol,'futures',limit); res.json(depth); }catch(e){res.status(500).json({ error: e.message });}
});

module.exports = router;
