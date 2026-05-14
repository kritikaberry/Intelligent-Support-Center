"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.computeSlaDeadline = computeSlaDeadline;
exports.recordEvent = recordEvent;
exports.createTicketFromCommunication = createTicketFromCommunication;
exports.transitionStatus = transitionStatus;
exports.recordSupportResponse = recordSupportResponse;
exports.recordCustomerReply = recordCustomerReply;
const uuid_1 = require("uuid");
const stores_1 = require("../stores");
const config_1 = require("../utils/config");
const eventBus_1 = require("../utils/eventBus");
const routing_1 = require("../pipeline/routing");
const triage_1 = require("../pipeline/triage");
const topicService_1 = require("./topicService");
const bugService_1 = require("./bugService");
const notificationService_1 = require("./notificationService");
function computeSlaDeadline(createdAt, priority) {
    return new Date(createdAt.getTime() + config_1.config.slaByPriorityMs[priority]);
}
function recordEvent(ticketId, eventType, actorType = 'system', actorId, metadata = {}) {
    const event = {
        id: (0, uuid_1.v4)(),
        ticketId,
        timestamp: new Date(),
        eventType,
        actorType,
        actorId,
        metadata,
    };
    stores_1.store.ticketEvents.push(event);
    eventBus_1.eventBus.emitTyped('ticketEvent', event);
    return event;
}
function createTicketFromCommunication(communication) {
    const triage = (0, triage_1.triageCommunication)(communication);
    const now = new Date();
    const ticket = {
        id: (0, uuid_1.v4)(),
        createdAt: now,
        updatedAt: now,
        customerEmail: communication.customerEmail,
        customerName: communication.customerName,
        subject: communication.subject,
        description: communication.content,
        communicationSource: communication.source,
        sentimentScore: triage.sentimentScore,
        sentimentCategory: triage.sentimentCategory,
        urgencyLevel: triage.urgencyLevel,
        priority: triage.priority,
        category: triage.category,
        region: triage.region,
        status: 'active',
        isStale: false,
        needsFollowUp: false,
        slaDeadline: computeSlaDeadline(now, triage.priority),
        tags: [],
        relatedTickets: [],
        needsReview: triage.needsReview || triage.sentimentCategory === 'Negative',
    };
    stores_1.store.tickets.set(ticket.id, ticket);
    recordEvent(ticket.id, 'created');
    // Routing
    const decision = (0, routing_1.routeTicket)(ticket);
    if (decision.assignment) {
        ticket.assignedTo = decision.assignment.supportMemberId;
        ticket.assignedAt = decision.assignment.assignedAt;
        ticket.updatedAt = new Date();
        stores_1.store.tickets.set(ticket.id, ticket);
        recordEvent(ticket.id, 'assigned', 'system', decision.assignment.supportMemberId, {
            reason: decision.reason,
        });
        (0, notificationService_1.queueNotification)({
            recipientId: decision.assignment.supportMemberId,
            type: 'ticket_assigned',
            ticketId: ticket.id,
            channels: ['email', 'in_app'],
            priority: triage.priority === 'P1' || triage.priority === 'P2' ? 'urgent' : 'normal',
            message: `New ${triage.priority} ticket assigned: "${ticket.subject}"`,
        });
    }
    // Topic + bug indexing for analytics
    for (const topic of (0, topicService_1.extractTopicsFromTicket)(ticket)) {
        (0, topicService_1.recordQuestionTopic)(topic, ticket);
    }
    const bug = (0, bugService_1.extractBugFromTicket)(ticket);
    if (bug)
        (0, bugService_1.recordBugReport)(bug, ticket);
    eventBus_1.eventBus.emitTyped('ticketCreated', ticket);
    eventBus_1.eventBus.emitTyped('ticketUpdated', ticket);
    eventBus_1.eventBus.emitTyped('metricsChanged');
    return ticket;
}
function transitionStatus(ticketId, status, actorId, actorType = 'system') {
    const ticket = stores_1.store.tickets.get(ticketId);
    if (!ticket)
        return undefined;
    const prev = ticket.status;
    ticket.status = status;
    ticket.updatedAt = new Date();
    if (status === 'closed') {
        ticket.closedAt = new Date();
        ticket.slaMet = ticket.closedAt <= ticket.slaDeadline;
        ticket.resolutionTime = ticket.closedAt.getTime() - ticket.createdAt.getTime();
        // Free up assignee workload
        if (ticket.assignedTo) {
            const member = stores_1.store.teamMembers.get(ticket.assignedTo);
            if (member && member.currentWorkload > 0) {
                member.currentWorkload -= 1;
                stores_1.store.teamMembers.set(member.id, member);
            }
        }
    }
    stores_1.store.tickets.set(ticket.id, ticket);
    recordEvent(ticket.id, status === 'closed' ? 'closed' : status === 'stale' ? 'marked_stale' : 'responded', actorType, actorId, { from: prev, to: status });
    eventBus_1.eventBus.emitTyped('ticketUpdated', ticket);
    eventBus_1.eventBus.emitTyped('metricsChanged');
    return ticket;
}
function recordSupportResponse(ticketId, supportMemberId) {
    const ticket = stores_1.store.tickets.get(ticketId);
    if (!ticket)
        return undefined;
    const now = new Date();
    if (!ticket.responseTime) {
        ticket.responseTime = now.getTime() - ticket.createdAt.getTime();
    }
    ticket.lastResponseAt = now;
    ticket.status = 'pending_reply';
    ticket.isStale = false;
    ticket.updatedAt = now;
    stores_1.store.tickets.set(ticket.id, ticket);
    recordEvent(ticket.id, 'responded', 'support_member', supportMemberId);
    eventBus_1.eventBus.emitTyped('ticketUpdated', ticket);
    eventBus_1.eventBus.emitTyped('metricsChanged');
    return ticket;
}
function recordCustomerReply(ticketId) {
    const ticket = stores_1.store.tickets.get(ticketId);
    if (!ticket)
        return undefined;
    const now = new Date();
    ticket.lastCustomerReplyAt = now;
    ticket.status = 'active';
    ticket.isStale = false;
    ticket.updatedAt = now;
    stores_1.store.tickets.set(ticket.id, ticket);
    recordEvent(ticket.id, 'customer_replied', 'customer', ticket.customerEmail);
    if (ticket.assignedTo) {
        (0, notificationService_1.queueNotification)({
            recipientId: ticket.assignedTo,
            type: 'customer_reply',
            ticketId: ticket.id,
            channels: ['email', 'in_app'],
            priority: 'normal',
            message: `Customer replied on "${ticket.subject}"`,
        });
    }
    eventBus_1.eventBus.emitTyped('ticketUpdated', ticket);
    eventBus_1.eventBus.emitTyped('metricsChanged');
    return ticket;
}
//# sourceMappingURL=ticketService.js.map