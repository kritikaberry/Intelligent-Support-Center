import { v4 as uuid } from 'uuid';
import {
  Priority,
  SupportCommunication,
  Ticket,
  TicketEvent,
  TicketEventType,
  TicketStatus,
} from '../types';
import { store } from '../stores';
import { config } from '../utils/config';
import { eventBus } from '../utils/eventBus';
import { routeTicket } from '../pipeline/routing';
import { triageCommunication } from '../pipeline/triage';
import {
  extractTopicsFromTicket,
  recordQuestionTopic,
} from './topicService';
import { extractBugFromTicket, recordBugReport } from './bugService';
import { queueNotification } from './notificationService';

export function computeSlaDeadline(createdAt: Date, priority: Priority): Date {
  return new Date(createdAt.getTime() + config.slaByPriorityMs[priority]);
}

export function recordEvent(
  ticketId: string,
  eventType: TicketEventType,
  actorType: TicketEvent['actorType'] = 'system',
  actorId?: string,
  metadata: Record<string, unknown> = {}
): TicketEvent {
  const event: TicketEvent = {
    id: uuid(),
    ticketId,
    timestamp: new Date(),
    eventType,
    actorType,
    actorId,
    metadata,
  };
  store.ticketEvents.push(event);
  eventBus.emitTyped('ticketEvent', event);
  return event;
}

export function createTicketFromCommunication(
  communication: SupportCommunication
): Ticket {
  const triage = triageCommunication(communication);
  const now = new Date();

  const ticket: Ticket = {
    id: uuid(),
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

  store.tickets.set(ticket.id, ticket);
  recordEvent(ticket.id, 'created');

  // Routing
  const decision = routeTicket(ticket);
  if (decision.assignment) {
    ticket.assignedTo = decision.assignment.supportMemberId;
    ticket.assignedAt = decision.assignment.assignedAt;
    ticket.updatedAt = new Date();
    store.tickets.set(ticket.id, ticket);
    recordEvent(ticket.id, 'assigned', 'system', decision.assignment.supportMemberId, {
      reason: decision.reason,
    });
    queueNotification({
      recipientId: decision.assignment.supportMemberId,
      type: 'ticket_assigned',
      ticketId: ticket.id,
      channels: ['email', 'in_app'],
      priority: triage.priority === 'P1' || triage.priority === 'P2' ? 'urgent' : 'normal',
      message: `New ${triage.priority} ticket assigned: "${ticket.subject}"`,
    });
  }

  // Topic + bug indexing for analytics
  for (const topic of extractTopicsFromTicket(ticket)) {
    recordQuestionTopic(topic, ticket);
  }
  const bug = extractBugFromTicket(ticket);
  if (bug) recordBugReport(bug, ticket);

  eventBus.emitTyped('ticketCreated', ticket);
  eventBus.emitTyped('ticketUpdated', ticket);
  eventBus.emitTyped('metricsChanged');

  return ticket;
}

export function transitionStatus(
  ticketId: string,
  status: TicketStatus,
  actorId?: string,
  actorType: TicketEvent['actorType'] = 'system'
): Ticket | undefined {
  const ticket = store.tickets.get(ticketId);
  if (!ticket) return undefined;
  const prev = ticket.status;
  ticket.status = status;
  ticket.updatedAt = new Date();
  if (status === 'closed') {
    ticket.closedAt = new Date();
    ticket.slaMet = ticket.closedAt <= ticket.slaDeadline;
    ticket.resolutionTime = ticket.closedAt.getTime() - ticket.createdAt.getTime();
    // Free up assignee workload
    if (ticket.assignedTo) {
      const member = store.teamMembers.get(ticket.assignedTo);
      if (member && member.currentWorkload > 0) {
        member.currentWorkload -= 1;
        store.teamMembers.set(member.id, member);
      }
    }
  }
  store.tickets.set(ticket.id, ticket);
  recordEvent(
    ticket.id,
    status === 'closed' ? 'closed' : status === 'stale' ? 'marked_stale' : 'responded',
    actorType,
    actorId,
    { from: prev, to: status }
  );
  eventBus.emitTyped('ticketUpdated', ticket);
  eventBus.emitTyped('metricsChanged');
  return ticket;
}

export function recordSupportResponse(ticketId: string, supportMemberId: string): Ticket | undefined {
  const ticket = store.tickets.get(ticketId);
  if (!ticket) return undefined;
  const now = new Date();
  if (!ticket.responseTime) {
    ticket.responseTime = now.getTime() - ticket.createdAt.getTime();
  }
  ticket.lastResponseAt = now;
  ticket.status = 'pending_reply';
  ticket.isStale = false;
  ticket.updatedAt = now;
  store.tickets.set(ticket.id, ticket);
  recordEvent(ticket.id, 'responded', 'support_member', supportMemberId);
  eventBus.emitTyped('ticketUpdated', ticket);
  eventBus.emitTyped('metricsChanged');
  return ticket;
}

export function recordCustomerReply(ticketId: string): Ticket | undefined {
  const ticket = store.tickets.get(ticketId);
  if (!ticket) return undefined;
  const now = new Date();
  ticket.lastCustomerReplyAt = now;
  ticket.status = 'active';
  ticket.isStale = false;
  ticket.updatedAt = now;
  store.tickets.set(ticket.id, ticket);
  recordEvent(ticket.id, 'customer_replied', 'customer', ticket.customerEmail);
  if (ticket.assignedTo) {
    queueNotification({
      recipientId: ticket.assignedTo,
      type: 'customer_reply',
      ticketId: ticket.id,
      channels: ['email', 'in_app'],
      priority: 'normal',
      message: `Customer replied on "${ticket.subject}"`,
    });
  }
  eventBus.emitTyped('ticketUpdated', ticket);
  eventBus.emitTyped('metricsChanged');
  return ticket;
}
