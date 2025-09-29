import { useState, useEffect } from 'react';
import TradingChart from './components/TradingChart';
import OrderBook from './components/OrderBook';
import TradesTape from './components/TradesTape';
import Controls from './components/Controls';
import './styles.css';
import { getManipulation } from './api';

export default function App(){
  const [symbol,setSymbol] = useState('BTCUSDT');
  const [market,setMarket] = useState('spot');
  const [interval,setInterval] = useState('1m');
  const [manip,setManip] = useState(null);
  useEffect(()=>{ (async ()=>{ const m = await getManipulation(); setManip(m.manipulation); })(); }, []);
  return (<div><div className="card" style={{ margin:12, display:'flex', justifyContent:'space-between' }}><div style={{ fontWeight:700 }}>Bybit Aggregator — FINAL</div><div>{manip?.enabled ? `MANIPULATION ON (${manip.mode})` : 'live'}</div></div><Controls {...{symbol,setSymbol,market,setMarket,interval,setInterval}}/><div style={{ display:'grid', gridTemplateColumns:'2fr 1fr', gap:12, padding:12 }}><TradingChart {...{symbol,market,interval}}/><div style={{ display:'grid', gap:12 }}><OrderBook {...{symbol,market}}/><TradesTape {...{symbol,market}}/></div></div></div>);
}
