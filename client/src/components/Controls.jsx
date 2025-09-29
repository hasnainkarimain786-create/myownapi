export default function Controls({ symbol, setSymbol, market, setMarket, interval, setInterval }){
  const symbols = ['BTCUSDT','ETHUSDT','BNBUSDT','SOLUSDT'];
  const intervals = ['1m','5m','15m','30m','1h','2h','4h','1d'];
  return (<div className="controls"><select value={symbol} onChange={e=>setSymbol(e.target.value)}>{symbols.map(s=><option key={s} value={s}>{s}</option>)}</select><select value={market} onChange={e=>setMarket(e.target.value)}><option value="spot">Spot</option><option value="futures">Futures</option></select><select value={interval} onChange={e=>setInterval(e.target.value)}>{intervals.map(i=><option key={i} value={i}>{i}</option>)}</select></div>);
}
