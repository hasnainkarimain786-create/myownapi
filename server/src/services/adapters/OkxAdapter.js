const axios = require('axios');
class OkxAdapter {
  constructor(){ this.base = 'https://www.okx.com/api/v5/market'; this._healthy=true; }
  async connect(){}
  isHealthy(){ return this._healthy; }
  async getKlines(symbol, interval, market='spot', limit=500){
    const instId = this._okxSymbol(symbol, market==='futures'?'SWAP':'SPOT');
    const { data } = await axios.get(`${this.base}/candles`, { params:{ instId, bar: this._okxBar(interval), limit }, timeout:15000 });
    const list = data?.data || [];
    return list.map(k=>({ time: Number(k[0]), open:+k[1], high:+k[2], low:+k[3], close:+k[4], volume:+k[5] }));
  }
  async getDepth(symbol, market='spot', limit=50){
    const instId = this._okxSymbol(symbol, market==='futures'?'SWAP':'SPOT');
    const { data } = await axios.get(`${this.base}/books`, { params:{ instId, sz: String(limit) }, timeout:10000 });
    const row = data?.data?.[0]||{};
    const bids = (row.bids||[]).map(([p,q])=>[Number(p),Number(q)]);
    const asks = (row.asks||[]).map(([p,q])=>[Number(p),Number(q)]);
    return { bids, asks };
  }
  _okxSymbol(symbol, instType='SPOT'){ return `${symbol.slice(0,3)}-${symbol.slice(3,6)}-${instType==='SWAP'?'SWAP':''}`.replace(/-$/,''); }
  _okxBar(interval){ const map={'1m':'1m','5m':'5m','15m':'15m','30m':'30m','1h':'1H','2h':'2H','4h':'4H','1d':'1D'}; return map[interval]||'1m'; }
}
module.exports = OkxAdapter;
