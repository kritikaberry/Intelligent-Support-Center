"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.attachWebSocket = attachWebSocket;
const ws_1 = require("ws");
const eventBus_1 = require("../utils/eventBus");
const metricsService_1 = require("../services/metricsService");
function attachWebSocket(server) {
    const wss = new ws_1.WebSocketServer({ server, path: '/ws' });
    const broadcast = (payload) => {
        const data = JSON.stringify(payload);
        for (const client of wss.clients) {
            if (client.readyState === ws_1.WebSocket.OPEN)
                client.send(data);
        }
    };
    wss.on('connection', socket => {
        socket.send(JSON.stringify({ type: 'metrics', data: (0, metricsService_1.getRealTimeMetrics)() }));
    });
    // Push metrics on every relevant change (cache-invalidated)
    eventBus_1.eventBus.onTyped('metricsChanged', () => {
        broadcast({ type: 'metrics', data: (0, metricsService_1.getRealTimeMetrics)() });
    });
    eventBus_1.eventBus.onTyped('ticketCreated', ticket => {
        broadcast({ type: 'ticket_created', data: ticket });
    });
    eventBus_1.eventBus.onTyped('ticketUpdated', ticket => {
        broadcast({ type: 'ticket_updated', data: ticket });
    });
    eventBus_1.eventBus.onTyped('notificationQueued', (n) => {
        broadcast({ type: 'notification', data: n });
    });
    return wss;
}
//# sourceMappingURL=websocket.js.map