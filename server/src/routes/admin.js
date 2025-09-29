const express = require('express');
const router = express.Router();
const svc = require('../services/AggregatorService');

router.get('/manipulation', async (req,res)=>{
  try{ res.json({ ok:true, manipulation: svc.getManipulation(), provider: svc.active }); }catch(e){ res.status(500).json({ error: e.message }); }
});

router.post('/manipulation', express.json(), (req,res)=>{
  try{
    const { enabled, mode, factor, spikePercent, durationMs } = req.body || {};
    const out = svc.setManipulation({ enabled, mode, factor, spikePercent, durationMs });
    res.json({ ok:true, manipulation: out });
  }catch(e){ res.status(500).json({ error: e.message }); }
});

router.post('/spike', express.json(), (req,res)=>{
  try{
    const { percent, durationSec } = req.body || {};
    const ms = (durationSec||30)*1000;
    const out = svc.setManipulation({ enabled:true, mode:'spike', spikePercent: percent||5, durationMs: ms });
    res.json({ ok:true, manipulation: out });
  }catch(e){ res.status(500).json({ error: e.message }); }
});

module.exports = router;
