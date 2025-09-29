import { useEffect, useState } from 'react';
import { getDepth } from '../api';
import { io } from 'socket.io-client';

export default function OrderBook({ symbol='BTCUSDT', market='spot', limit=15 }) {
  const [depth, setDepth] = useState({ bids:[], asks:[] });
  useEffect(()=>{
    let s;
    (async ()=>{
      setDepth(await getDepth({ symbol, market, limit:50 }));
      s = io(import.meta.env.VITE_API || 'http://localhost:3001', { transports:['websocket'] });
      s.emit('subscribe', { symbol, market });
      s.on('depth', (payload)=>{ if(payload.symbol===symbol && payload.market===market) setDepth(payload.depth); });
    })();
    return ()=> s?.disconnect();
  }, [symbol, market]);
  return (<div className="card"><h3>Order Book — {symbol}</h3><div style={{ display:'grid', gridTemplateColumns:'1fr 1fr' }}><div><strong>Asks</strong>{depth.asks?.slice(0,limit).map((a,i)=>(<div key={i}>{a[0]} • {a[1]}</div>))}</div><div><strong>Bids</strong>{depth.bids?.slice(0,limit).map((b,i)=>(<div key={i}>{b[0]} • {b[1]}</div>))}</div></div></div>);
}
