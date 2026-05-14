"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.queueNotification = queueNotification;
exports.listNotifications = listNotifications;
const uuid_1 = require("uuid");
const stores_1 = require("../stores");
const eventBus_1 = require("../utils/eventBus");
const MAX_ATTEMPTS = 3;
function queueNotification(input) {
    const notification = {
        id: (0, uuid_1.v4)(),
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
    stores_1.store.notifications.push(notification);
    eventBus_1.eventBus.emitTyped('notificationQueued', notification);
    void deliver(notification);
    return notification;
}
async function deliver(notification) {
    notification.attempts += 1;
    try {
        // Mock delivery: simulate occasional transient failure on email channel
        await new Promise(r => setTimeout(r, 50));
        if (Math.random() < 0.05 && notification.attempts < MAX_ATTEMPTS) {
            throw new Error('Mock transient email provider failure');
        }
        notification.status = 'sent';
        eventBus_1.eventBus.emitTyped('notificationSent', notification);
    }
    catch {
        if (notification.attempts >= MAX_ATTEMPTS) {
            notification.status = 'dead_letter';
            stores_1.store.deadLetterQueue.push(notification);
        }
        else {
            notification.status = 'queued';
            setTimeout(() => deliver(notification), 1000 * Math.pow(2, notification.attempts));
        }
    }
}
function listNotifications(opts = {}) {
    const limit = opts.limit ?? 50;
    return stores_1.store.notifications
        .filter(n => (opts.recipientId ? n.recipientId === opts.recipientId : true))
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, limit);
}
//# sourceMappingURL=notificationService.js.map