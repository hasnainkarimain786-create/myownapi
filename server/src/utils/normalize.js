function normalizeKlinesToBinance(candles) {
  return candles.map(c => [
    c.time,
    String(c.open),
    String(c.high),
    String(c.low),
    String(c.close),
    String(c.volume),
    (c.closeTime ?? (c.time + 60_000)),
    '0','0','0','0','0','0'
  ]);
}
function normalizeDepthToBinance({ bids, asks, lastUpdateId }) {
  return {
    lastUpdateId: lastUpdateId || Date.now(),
    bids: bids.map(([p,q])=>[String(p),String(q)]),
    asks: asks.map(([p,q])=>[String(p),String(q)]),
  };
}
module.exports = { normalizeKlinesToBinance, normalizeDepthToBinance };
