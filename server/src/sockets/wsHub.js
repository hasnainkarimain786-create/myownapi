const { Server } = require('socket.io');
function initWs(server) {
  const io = new Server(server, { cors: { origin: '*' } });
  io.on('connection', (socket) => {
    socket.on('subscribe', ({ symbol, market='spot' }) => { socket.join(`${market}:${symbol}`); });
    socket.on('unsubscribe', ({ symbol, market='spot' }) => { socket.leave(`${market}:${symbol}`); });
  });
  function broadcastPrice(symbol, market, price){ io.to(`${market}:${symbol}`).emit('price',{ symbol, market, price, ts: Date.now() }); }
  function broadcastDepth(symbol, market, depth){ io.to(`${market}:${symbol}`).emit('depth',{ symbol, market, depth, ts: Date.now() }); }
  function broadcastTrade(symbol, market, trade){ io.to(`${market}:${symbol}`).emit('trade',{ symbol, market, trade, ts: Date.now() }); }
  function broadcastKline(symbol, market, interval, candle){ io.to(`${market}:${symbol}`).emit('kline',{ symbol, market, interval, candle, ts: Date.now() }); }
  function broadcastManipulation(status){ io.emit('manipulation',{ status, ts: Date.now() }); }
  return { io, broadcastPrice, broadcastDepth, broadcastTrade, broadcastKline, broadcastManipulation };
}
module.exports = { initWs };
