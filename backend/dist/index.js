"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const http_1 = __importDefault(require("http"));
const cors_1 = __importDefault(require("cors"));
const express_1 = __importDefault(require("express"));
const routes_1 = require("./api/routes");
const websocket_1 = require("./api/websocket");
const seed_1 = require("./seed");
const staleScanner_1 = require("./services/staleScanner");
const config_1 = require("./utils/config");
const eventBus_1 = require("./utils/eventBus");
const stores_1 = require("./stores");
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.json({ limit: '1mb' }));
app.get('/health', (_req, res) => {
    res.json({ status: 'ok', uptime: process.uptime() });
});
app.use('/api', routes_1.router);
// Invalidate cache on relevant events so metrics stay fresh
eventBus_1.eventBus.onTyped('metricsChanged', () => stores_1.store.cacheInvalidate('metrics:'));
eventBus_1.eventBus.onTyped('ticketCreated', () => stores_1.store.cacheInvalidate('metrics:'));
eventBus_1.eventBus.onTyped('ticketUpdated', () => stores_1.store.cacheInvalidate('metrics:'));
(0, seed_1.runSeed)();
const server = http_1.default.createServer(app);
(0, websocket_1.attachWebSocket)(server);
(0, staleScanner_1.startStaleScanner)();
server.listen(config_1.config.port, () => {
    /* eslint-disable no-console */
    console.log(`[isc] Intelligent Support Center backend running on http://localhost:${config_1.config.port}`);
    console.log('[isc] Mock auth: POST /api/auth/login  username=manager password=demo  (or username=agent)');
});
//# sourceMappingURL=index.js.map