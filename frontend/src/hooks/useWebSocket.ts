import { useEffect, useRef } from 'react';

export type WsMessage =
  | { type: 'metrics'; data: unknown }
  | { type: 'ticket_created'; data: unknown }
  | { type: 'ticket_updated'; data: unknown }
  | { type: 'notification'; data: unknown };

export function useWebSocket(onMessage: (msg: WsMessage) => void): void {
  const handlerRef = useRef(onMessage);
  handlerRef.current = onMessage;

  useEffect(() => {
    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const url = `${proto}://${window.location.host}/ws`;
    const ws = new WebSocket(url);
    ws.addEventListener('message', ev => {
      try {
        const parsed = JSON.parse(ev.data) as WsMessage;
        handlerRef.current(parsed);
      } catch {
        // ignore
      }
    });
    let pingTimer: number | undefined;
    ws.addEventListener('open', () => {
      pingTimer = window.setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) ws.send('ping');
      }, 25_000);
    });
    return () => {
      if (pingTimer) window.clearInterval(pingTimer);
      ws.close();
    };
  }, []);
}
