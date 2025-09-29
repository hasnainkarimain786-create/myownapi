const express = require('express');
const http = require('http');
const cors = require('cors');
const { connectDB } = require('./db');
const { PORT } = require('./config');
const routes = require('./routes/api');
const adminRoutes = require('./routes/admin');
const svc = require('./services/AggregatorService');
const { initWs } = require('./sockets/wsHub');

(async () => {
  await connectDB();
  await svc.init();

  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use('/admin', adminRoutes);
  app.use('/', routes);

  const server = http.createServer(app);
  const hub = initWs(server);

  svc.on('price', ({ symbol, market, price }) => hub.broadcastPrice(symbol, market, price));
  svc.on('depth', ({ symbol, market, depth }) => hub.broadcastDepth(symbol, market, depth));
  svc.on('trade', ({ symbol, market, trade }) => hub.broadcastTrade(symbol, market, trade));
  svc.on('kline', ({ symbol, market, interval, candle }) => hub.broadcastKline(symbol, market, interval, candle));
  svc.on('manipulation:changed', (m) => hub.broadcastManipulation(m));

  server.listen(PORT, () => console.log(`🚀 API listening on http://localhost:${PORT}`));
})();
