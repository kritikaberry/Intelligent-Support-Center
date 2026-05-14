import { store } from '../stores';
import { config } from '../utils/config';
import { eventBus } from '../utils/eventBus';
import { recordEvent } from './ticketService';
import { queueNotification } from './notificationService';

const HOUR = 60 * 60 * 1000;

export function scanForStaleness(now: Date = new Date()): { staleMarked: number; followUpFlagged: number } {
  let staleMarked = 0;
  let followUpFlagged = 0;
  for (const ticket of store.getTickets()) {
    if (ticket.status === 'closed') continue;
    const createdMs = now.getTime() - ticket.createdAt.getTime();
    const sinceReplyMs = ticket.lastCustomerReplyAt
      ? now.getTime() - ticket.lastCustomerReplyAt.getTime()
      : 0;

    const becameStale =
      !ticket.lastResponseAt && createdMs > config.staleHours.sinceCreation * HOUR;
    const stagnantAfterReply =
      ticket.lastCustomerReplyAt &&
      sinceReplyMs > config.staleHours.sinceLastReply * HOUR &&
      (!ticket.lastResponseAt || ticket.lastResponseAt < ticket.lastCustomerReplyAt);

    if (becameStale || stagnantAfterReply) {
      if (!ticket.isStale) {
        ticket.isStale = true;
        ticket.status = 'stale';
        ticket.updatedAt = now;
        store.tickets.set(ticket.id, ticket);
        recordEvent(ticket.id, 'marked_stale');
        staleMarked += 1;
        if (ticket.assignedTo) {
          queueNotification({
            recipientId: ticket.assignedTo,
            type: 'ticket_stale',
            ticketId: ticket.id,
            channels: ['email', 'in_app'],
            priority: 'urgent',
            message: `Ticket "${ticket.subject}" has gone stale`,
          });
        }
      }
    }

    // Follow-up: pending_reply > 72h since last response
    if (
      ticket.status === 'pending_reply' &&
      ticket.lastResponseAt &&
      now.getTime() - ticket.lastResponseAt.getTime() > config.followUpHours * HOUR &&
      !ticket.needsFollowUp
    ) {
      ticket.needsFollowUp = true;
      ticket.updatedAt = now;
      store.tickets.set(ticket.id, ticket);
      followUpFlagged += 1;
    }
  }
  if (staleMarked || followUpFlagged) {
    eventBus.emitTyped('metricsChanged');
  }
  return { staleMarked, followUpFlagged };
}

export function startStaleScanner(): NodeJS.Timeout {
  return setInterval(() => scanForStaleness(), config.staleScanIntervalMs);
}
