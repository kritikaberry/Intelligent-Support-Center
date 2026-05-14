import http from 'http';
import cors from 'cors';
import express from 'express';
import { router } from './api/routes';
import { attachWebSocket } from './api/websocket';
import { runSeed } from './seed';
import { startStaleScanner } from './services/staleScanner';
import { config } from './utils/config';
import { eventBus } from './utils/eventBus';
import { store } from './stores';

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

app.use('/api', router);

// Invalidate cache on relevant events so metrics stay fresh
eventBus.onTyped('metricsChanged', () => store.cacheInvalidate('metrics:'));
eventBus.onTyped('ticketCreated', () => store.cacheInvalidate('metrics:'));
eventBus.onTyped('ticketUpdated', () => store.cacheInvalidate('metrics:'));

runSeed();

const server = http.createServer(app);
attachWebSocket(server);
startStaleScanner();

server.listen(config.port, () => {
  /* eslint-disable no-console */
  console.log(`[isc] Intelligent Support Center backend running on http://localhost:${config.port}`);
  console.log('[isc] Mock auth: POST /api/auth/login  username=manager password=demo  (or username=agent)');
});
