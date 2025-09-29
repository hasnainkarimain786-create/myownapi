const axios = require('axios');
class MexcAdapter {
  constructor(){ this._healthy=true; }
  async connect(){}
  isHealthy(){ return this._healthy; }
  async getKlines(symbol, interval, market='spot', limit=500){
    if(market==='futures'){
      const { data } = await axios.get(`https://contract.mexc.com/api/v1/contract/kline/${symbol}`, { params:{ interval: this._mapInterval(interval), limit }, timeout:15000 });
      return (data?.data||[]).map(k=>({ time:+k.t, open:+k.o, high:+k.h, low:+k.l, close:+k.c, volume:+k.v }));
    } else {
      const { data } = await axios.get('https://api.mexc.com/api/v3/klines', { params:{ symbol, interval, limit }, timeout:15000 });
      return data.map(k=>({ time:k[0], open:+k[1], high:+k[2], low:+k[3], close:+k[4], volume:+k[5] }));
    }
  }
  async getDepth(symbol, market='spot', limit=50){
    const { data } = await axios.get('https://api.mexc.com/api/v3/depth', { params:{ symbol, limit }, timeout:10000 });
    return { bids: data.bids.map(([p,q])=>[+p,+q]), asks: data.asks.map(([p,q])=>[+p,+q]) };
  }
  _mapInterval(i){ const map={'1m':'Min1','5m':'Min5','15m':'Min15','30m':'Min30','1h':'Hour1','2h':'Hour2','4h':'Hour4','1d':'Day1'}; return map[i]||'Min1'; }
}
module.exports = MexcAdapter;
