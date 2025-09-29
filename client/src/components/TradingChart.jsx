import { useEffect, useRef, useState } from 'react';
import { createChart } from 'lightweight-charts';
import { getKlines } from '../api';
import { io } from 'socket.io-client';

export default function TradingChart({ symbol='BTCUSDT', market='spot', interval='1m', height=460 }) {
  const ref = useRef(null);
  const seriesRef = useRef(null);
  const socketRef = useRef(null);
  const [providerKlineInterval, setProviderKlineInterval] = useState(interval);

  useEffect(()=>{
    const chart = createChart(ref.current, { width: ref.current.clientWidth, height, layout:{ background:{ color:'#0b1220'}, textColor:'#dbeafe'}, timeScale:{ timeVisible:true } });
    const series = chart.addCandlestickSeries({ upColor:'#22c55e', downColor:'#ef4444' });
    seriesRef.current = series;
    const resize = () => chart.applyOptions({ width: ref.current.clientWidth });
    window.addEventListener('resize', resize);
    return ()=>{ window.removeEventListener('resize', resize); chart.remove(); };
  }, [height]);

  useEffect(()=>{
    let s;
    (async ()=>{
      const kl = await getKlines({ symbol, interval, market, limit:200 });
      seriesRef.current.setData(kl.map(k=>({ time: Math.floor(k[0]/1000), open:+k[1], high:+k[2], low:+k[3], close:+k[4] })));
      // subscribe to socket.io
      s = io(import.meta.env.VITE_API || 'http://localhost:3001', { transports:['websocket'] });
      s.emit('subscribe', { symbol, market });
      s.on('kline', (msg)=>{
        if(msg.symbol===symbol && msg.market===market && msg.interval===interval){
          const c = msg.candle;
          seriesRef.current.update({ time: c.time, open: c.open, high: c.high, low: c.low, close: c.close });
        }
      });
      s.on('manipulation', (payload)=>{ console.log('manipulation', payload); });
      socketRef.current = s;
    })();
    return ()=>{ socketRef.current?.disconnect(); };
  }, [symbol, market, interval]);

  return <div ref={ref} className="card" style={{ width:'100%', height }} />;
}
