import { store } from '../stores';
import { createTicketFromCommunication, recordEvent, recordSupportResponse, transitionStatus, computeSlaDeadline } from '../services/ticketService';
import { parseCommunication } from '../pipeline/parser';
import { seedTeamMembers } from './teamMembers';
import {
  RANDOM_BUG_SUBJECTS,
  RANDOM_QUESTION_SUBJECTS,
  SAMPLE_COMMUNICATIONS,
} from './communications';
import { createFeatureLaunch } from '../services/launchService';
import { triageCommunication } from '../pipeline/triage';
import { v4 as uuid } from 'uuid';
import { Ticket } from '../types';

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;

function randomChoice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickEmailDomain(): { email: string; name: string; region?: string } {
  const samples = [
    { email: 'sam@acme.com', name: 'Sam Lee' },
    { email: 'mira@kraken.in', name: 'Mira Joshi' },
    { email: 'felix@studio.de', name: 'Felix Hoffmann' },
    { email: 'kara@biz.fr', name: 'Kara Lefevre' },
    { email: 'dora@startup.co.uk', name: 'Dora Reed' },
    { email: 'pablo@empresa.mx', name: 'Pablo Ruiz' },
    { email: 'misha@cool.io', name: 'Misha Kovac' },
  ];
  return randomChoice(samples);
}

/**
 * Backfill the past N days with realistic ticket history.
 * Some tickets are closed (so SLA + response/resolution times have data),
 * some still pending or active. A spike is injected post a fake launch.
 */
function seedHistoricalTickets(): void {
  const now = Date.now();
  const total = 220;

  for (let i = 0; i < total; i++) {
    const ageDays = Math.random() * 28; // last 28 days
    const createdAt = new Date(now - ageDays * DAY - Math.random() * HOUR * 12);
    const bias = Math.random();
    let subject: string;
    let content: string;
    let sourceEmail: { email: string; name: string };
    if (bias < 0.35) {
      subject = randomChoice(RANDOM_BUG_SUBJECTS);
      content = `${subject}. The issue happens consistently and is impacting our team. Please look into it.`;
      sourceEmail = pickEmailDomain();
    } else if (bias < 0.6) {
      subject = randomChoice(RANDOM_QUESTION_SUBJECTS);
      content = `${subject} — happy for any pointers when you have time, no rush.`;
      sourceEmail = pickEmailDomain();
    } else {
      const sample = randomChoice(SAMPLE_COMMUNICATIONS);
      subject = sample.subject;
      content = sample.content;
      sourceEmail = { email: sample.customerEmail, name: sample.customerName };
    }

    // Inject a spike around 10–12 days ago
    if (ageDays > 10 && ageDays < 12 && Math.random() < 0.6) {
      subject = `Dashboard chart not rendering after upgrade #${i}`;
      content = 'Bug after the new release — charts are not rendering on the dashboard. Several teammates report the same problem.';
    }

    const communication = parseCommunication({
      source: Math.random() < 0.85 ? 'email' : 'call',
      customerEmail: sourceEmail.email,
      customerName: sourceEmail.name,
      subject,
      content,
      timestamp: createdAt,
    });
    const triage = triageCommunication(communication);

    const ticket: Ticket = {
      id: uuid(),
      createdAt,
      updatedAt: createdAt,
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
      slaDeadline: computeSlaDeadline(createdAt, triage.priority),
      tags: [],
      relatedTickets: [],
      needsReview: triage.needsReview,
    };

    store.tickets.set(ticket.id, ticket);
    recordEvent(ticket.id, 'created');

    // Assign to a member round-robin by category match
    const candidates = store
      .getTeamMembers()
      .filter(m => m.expertise.includes(ticket.category) && m.available);
    const member = candidates.length ? candidates[i % candidates.length] : null;
    if (member && member.currentWorkload < member.maxWorkload) {
      ticket.assignedTo = member.id;
      ticket.assignedAt = new Date(createdAt.getTime() + Math.random() * HOUR);
      member.currentWorkload += 1;
      store.teamMembers.set(member.id, member);
      recordEvent(ticket.id, 'assigned', 'system', member.id);
    }

    // Lifecycle: some tickets get responses + close
    const roll = Math.random();
    if (ageDays > 1.5 && roll < 0.7) {
      // Has a support response
      const responseAt = new Date(createdAt.getTime() + Math.random() * HOUR * 6);
      ticket.lastResponseAt = responseAt;
      ticket.responseTime = responseAt.getTime() - ticket.createdAt.getTime();
      ticket.status = 'pending_reply';
      recordEvent(ticket.id, 'responded', 'support_member', ticket.assignedTo, { at: responseAt });

      if (roll < 0.55) {
        // And a customer reply + close
        const replyAt = new Date(responseAt.getTime() + Math.random() * HOUR * 8);
        ticket.lastCustomerReplyAt = replyAt;
        recordEvent(ticket.id, 'customer_replied', 'customer');
        const closedAt = new Date(replyAt.getTime() + Math.random() * HOUR * 12);
        ticket.closedAt = closedAt;
        ticket.status = 'closed';
        ticket.slaMet = closedAt <= ticket.slaDeadline;
        ticket.resolutionTime = closedAt.getTime() - ticket.createdAt.getTime();
        recordEvent(ticket.id, 'closed', 'support_member', ticket.assignedTo);
        if (ticket.assignedTo) {
          const m = store.teamMembers.get(ticket.assignedTo);
          if (m && m.currentWorkload > 0) {
            m.currentWorkload -= 1;
            store.teamMembers.set(m.id, m);
          }
        }
      }
    }

    ticket.updatedAt = new Date();
    store.tickets.set(ticket.id, ticket);
  }
}

function seedLaunches(): void {
  const now = new Date();
  createFeatureLaunch({
    name: 'New Dashboard 2.0',
    launchDate: new Date(now.getTime() - 12 * DAY),
    description: 'Major redesign of the customer-facing analytics dashboard.',
    affectedFeatures: ['Dashboard', 'Charts', 'Export'],
  });
  createFeatureLaunch({
    name: 'Webhook Retry Policy',
    launchDate: new Date(now.getTime() - 5 * DAY),
    description: 'New retry/backoff policy for outbound webhooks.',
    affectedFeatures: ['API', 'Webhooks'],
  });
}

function seedLiveSamples(): void {
  // Push the curated samples through the full live pipeline so events/notifications fire
  for (const sample of SAMPLE_COMMUNICATIONS) {
    const comm = parseCommunication({
      source: sample.source,
      customerEmail: sample.customerEmail,
      customerName: sample.customerName,
      subject: sample.subject,
      content: sample.content,
      timestamp: new Date(),
    });
    createTicketFromCommunication(comm);
  }
}

export function runSeed(): void {
  if (store.teamMembers.size > 0) return; // already seeded
  seedTeamMembers();
  seedHistoricalTickets();
  seedLaunches();
  seedLiveSamples();
}

export { seedTeamMembers };
