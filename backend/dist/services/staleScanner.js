"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.scanForStaleness = scanForStaleness;
exports.startStaleScanner = startStaleScanner;
const stores_1 = require("../stores");
const config_1 = require("../utils/config");
const eventBus_1 = require("../utils/eventBus");
const ticketService_1 = require("./ticketService");
const notificationService_1 = require("./notificationService");
const HOUR = 60 * 60 * 1000;
function scanForStaleness(now = new Date()) {
    let staleMarked = 0;
    let followUpFlagged = 0;
    for (const ticket of stores_1.store.getTickets()) {
        if (ticket.status === 'closed')
            continue;
        const createdMs = now.getTime() - ticket.createdAt.getTime();
        const sinceReplyMs = ticket.lastCustomerReplyAt
            ? now.getTime() - ticket.lastCustomerReplyAt.getTime()
            : 0;
        const becameStale = !ticket.lastResponseAt && createdMs > config_1.config.staleHours.sinceCreation * HOUR;
        const stagnantAfterReply = ticket.lastCustomerReplyAt &&
            sinceReplyMs > config_1.config.staleHours.sinceLastReply * HOUR &&
            (!ticket.lastResponseAt || ticket.lastResponseAt < ticket.lastCustomerReplyAt);
        if (becameStale || stagnantAfterReply) {
            if (!ticket.isStale) {
                ticket.isStale = true;
                ticket.status = 'stale';
                ticket.updatedAt = now;
                stores_1.store.tickets.set(ticket.id, ticket);
                (0, ticketService_1.recordEvent)(ticket.id, 'marked_stale');
                staleMarked += 1;
                if (ticket.assignedTo) {
                    (0, notificationService_1.queueNotification)({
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
        if (ticket.status === 'pending_reply' &&
            ticket.lastResponseAt &&
            now.getTime() - ticket.lastResponseAt.getTime() > config_1.config.followUpHours * HOUR &&
            !ticket.needsFollowUp) {
            ticket.needsFollowUp = true;
            ticket.updatedAt = now;
            stores_1.store.tickets.set(ticket.id, ticket);
            followUpFlagged += 1;
        }
    }
    if (staleMarked || followUpFlagged) {
        eventBus_1.eventBus.emitTyped('metricsChanged');
    }
    return { staleMarked, followUpFlagged };
}
function startStaleScanner() {
    return setInterval(() => scanForStaleness(), config_1.config.staleScanIntervalMs);
}
//# sourceMappingURL=staleScanner.js.map