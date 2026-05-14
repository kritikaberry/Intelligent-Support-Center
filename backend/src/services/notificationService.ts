import { v4 as uuid } from 'uuid';
import { Notification } from '../types';
import { store } from '../stores';
import { eventBus } from '../utils/eventBus';

export interface NotificationInput {
  recipientId: string;
  type: Notification['type'];
  ticketId: string;
  channels: Notification['channels'];
  priority: Notification['priority'];
  message: string;
}

const MAX_ATTEMPTS = 3;

export function queueNotification(input: NotificationInput): Notification {
  const notification: Notification = {
    id: uuid(),
    recipientId: input.recipientId,
    type: input.type,
    ticketId: input.ticketId,
    channels: input.channels,
    priority: input.priority,
    message: input.message,
    createdAt: new Date(),
    status: 'queued',
    attempts: 0,
  };
  store.notifications.push(notification);
  eventBus.emitTyped('notificationQueued', notification);
  void deliver(notification);
  return notification;
}

async function deliver(notification: Notification): Promise<void> {
  notification.attempts += 1;
  try {
    // Mock delivery: simulate occasional transient failure on email channel
    await new Promise(r => setTimeout(r, 50));
    if (Math.random() < 0.05 && notification.attempts < MAX_ATTEMPTS) {
      throw new Error('Mock transient email provider failure');
    }
    notification.status = 'sent';
    eventBus.emitTyped('notificationSent', notification);
  } catch {
    if (notification.attempts >= MAX_ATTEMPTS) {
      notification.status = 'dead_letter';
      store.deadLetterQueue.push(notification);
    } else {
      notification.status = 'queued';
      setTimeout(() => deliver(notification), 1000 * Math.pow(2, notification.attempts));
    }
  }
}

export function listNotifications(opts: { recipientId?: string; limit?: number } = {}): Notification[] {
  const limit = opts.limit ?? 50;
  return store.notifications
    .filter(n => (opts.recipientId ? n.recipientId === opts.recipientId : true))
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, limit);
}
