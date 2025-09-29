const axios = require('axios');
const WebSocket = require('ws');
const EventEmitter = require('events');
const SUPPORTED = ['BTCUSDT','ETHUSDT','BNBUSDT','SOLUSDT','ADAUSDT','XRPUSDT','DOGEUSDT'];

class BybitAdapter extends EventEmitter {
  constructor() { super(); this.wsSpot=null; this.wsLinear=null; this._healthy=false; }
  async connect(){
    this._connectWS('spot'); this._connectWS('linear');
  }
  _connectWS(category){
    const url = category==='spot' ? 'wss://stream.bybit.com/v5/public/spot' : 'wss://stream.bybit.com/v5/public/linear';
    const ws = new WebSocket(url);
    if(category==='spot') this.wsSpot = ws; else this.wsLinear = ws;
    ws.on('open', ()=>{
      try{
        const tickArgs = SUPPORTED.map(s=>`tickers.${s}`);
        ws.send(JSON.stringify({ op:'subscribe', args: tickArgs }));
        const obArgs = SUPPORTED.map(s=>`orderbook.1.${s}`);
        ws.send(JSON.stringify({ op:'subscribe', args: obArgs }));
        const tradeArgs = SUPPORTED.map(s=>`publicTrade.${s}`);
        ws.send(JSON.stringify({ op:'subscribe', args: tradeArgs }));
      }catch(e){}
    });
    ws.on('message', raw=>{
      try{
        const msg = JSON.parse(raw);
        if(msg.topic?.startsWith('tickers.') && msg.data){
          const d = msg.data;
          const price = Number(d.lastPrice);
          const symbol = d.symbol;
          const market = category==='spot' ? 'spot' : 'futures';
          if(!isNaN(price)) { this.emit('ticker',{ symbol, market, price }); this._healthy=true; }
        } else if(msg.topic?.startsWith('orderbook.') && msg.data){
          const symbol = msg.topic.split('.').pop();
          const market = category==='spot' ? 'spot' : 'futures';
          const bids = (msg.data.b||[]).map(l=>[Number(l[0]),Number(l[1])]);
          const asks = (msg.data.a||[]).map(l=>[Number(l[0]),Number(l[1])]);
          this.emit('depth',{ symbol, market, depth:{ bids, asks } }); this._healthy=true;
        } else if(msg.topic?.startsWith('publicTrade.') && msg.data){
          const symbol = msg.topic.split('.').pop();
          const market = category==='spot' ? 'spot' : 'futures';
          const trades = Array.isArray(msg.data) ? msg.data : [msg.data];
          trades.forEach(t=>{
            const trade = { price: Number(t.p), qty: Number(t.v), side: t.S, ts: Number(t.T) };
            this.emit('trade', { symbol, market, trade });
          });
          this._healthy=true;
        }
      }catch(e){}
    });
    ws.on('close', ()=>{ this._healthy=false; setTimeout(()=>this._connectWS(category),3000); });
    ws.on('error', ()=>{ this._healthy=false; });
  }
  isHealthy(){ return this._healthy; }
  async getKlines(symbol, interval, market='spot', limit=500){
    const cat = market==='futures' ? 'linear' : 'spot';
    const params = { category: cat, symbol, interval: this._mapInterval(interval), limit };
    const { data } = await axios.get('https://api.bybit.com/v5/market/kline', { params, timeout:15000 });
    const list = data?.result?.list || [];
    return list.map(k=>({ time: Number(k[0]), open:+k[1], high:+k[2], low:+k[3], close:+k[4], volume:+k[5] }));
  }
  async getDepth(symbol, market='spot', limit=50){
    const cat = market==='futures' ? 'linear' : 'spot';
    const { data } = await axios.get('https://api.bybit.com/v5/market/orderbook', { params:{ category: cat, symbol, limit }, timeout:10000 });
    const bids = (data?.result?.b||[]).map(l=>[Number(l[0]),Number(l[1])]);
    const asks = (data?.result?.a||[]).map(l=>[Number(l[0]),Number(l[1])]);
    return { bids, asks };
  }
  _mapInterval(i){ const map={'1m':'1','5m':'5','15m':'15','30m':'30','1h':'60','2h':'120','4h':'240','1d':'D'}; return map[i]||'1'; }
}

module.exports = BybitAdapter;
