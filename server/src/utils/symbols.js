const SUPPORTED = ['BTCUSDT','ETHUSDT','BNBUSDT','SOLUSDT','ADAUSDT','XRPUSDT','DOGEUSDT'];
function isSupported(s){ return SUPPORTED.includes(s); }
module.exports = { SUPPORTED, isSupported };
