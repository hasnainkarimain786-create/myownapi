import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
export default function TradesTape({ symbol='BTCUSDT', market='spot', maxRows=30 }) {
  const [trades, setTrades] = useState([]);
  useEffect(()=>{
    const s = io(import.meta.env.VITE_API || 'http://localhost:3001', { transports:['websocket'] });
    s.emit('subscribe', { symbol, market });
    s.on('trade', (payload)=>{ if(payload.symbol===symbol && payload.market===market) setTrades(prev=>[payload.trade,...prev].slice(0,maxRows)); });
    return ()=> s.disconnect();
  }, [symbol, market, maxRows]);
  return (<div className="card"><h3>Trades</h3>{trades.map((t,i)=>(<div key={i} style={{ display:'flex', justifyContent:'space-between' }}><div>{t.price}</div><div>{t.qty}</div><div style={{ color: t.side==='Buy' ? '#86efac' : '#fca5a5' }}>{t.side}</div></div>))}</div>);
}
