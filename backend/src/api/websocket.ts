import { Server as HttpServer } from 'http';
import { WebSocket, WebSocketServer } from 'ws';
import { eventBus } from '../utils/eventBus';
import { getRealTimeMetrics } from '../services/metricsService';
import { Notification } from '../types';

export function attachWebSocket(server: HttpServer): WebSocketServer {
  const wss = new WebSocketServer({ server, path: '/ws' });

  const broadcast = (payload: unknown) => {
    const data = JSON.stringify(payload);
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) client.send(data);
    }
  };

  wss.on('connection', socket => {
    socket.send(JSON.stringify({ type: 'metrics', data: getRealTimeMetrics() }));
  });

  // Push metrics on every relevant change (cache-invalidated)
  eventBus.onTyped('metricsChanged', () => {
    broadcast({ type: 'metrics', data: getRealTimeMetrics() });
  });

  eventBus.onTyped('ticketCreated', ticket => {
    broadcast({ type: 'ticket_created', data: ticket });
  });
  eventBus.onTyped('ticketUpdated', ticket => {
    broadcast({ type: 'ticket_updated', data: ticket });
  });
  eventBus.onTyped('notificationQueued', (n: Notification) => {
    broadcast({ type: 'notification', data: n });
  });

  return wss;
}
