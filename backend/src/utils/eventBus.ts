import { EventEmitter } from 'events';
import { Notification, Ticket, TicketEvent } from '../types';

export interface SystemEvents {
  ticketCreated: (ticket: Ticket) => void;
  ticketUpdated: (ticket: Ticket) => void;
  ticketEvent: (event: TicketEvent) => void;
  notificationQueued: (notification: Notification) => void;
  notificationSent: (notification: Notification) => void;
  metricsChanged: () => void;
}

class TypedEmitter extends EventEmitter {
  emitTyped<K extends keyof SystemEvents>(
    event: K,
    ...args: Parameters<SystemEvents[K]>
  ): boolean {
    return this.emit(event, ...args);
  }

  onTyped<K extends keyof SystemEvents>(event: K, listener: SystemEvents[K]): this {
    return this.on(event, listener as (...args: unknown[]) => void);
  }
}

export const eventBus = new TypedEmitter();
eventBus.setMaxListeners(50);
