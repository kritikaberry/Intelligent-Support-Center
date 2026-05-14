import { parseCommunication, RawCommunication } from '../pipeline/parser';
import { createTicketFromCommunication } from './ticketService';
import { Ticket } from '../types';
import {
  RANDOM_BUG_SUBJECTS,
  RANDOM_QUESTION_SUBJECTS,
  SAMPLE_COMMUNICATIONS,
} from '../seed/communications';

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

const RANDOM_CUSTOMERS = [
  { email: 'alex@acme.com', name: 'Alex Wang', region: 'NA' },
  { email: 'meera@biz.in', name: 'Meera Iyer', region: 'APAC' },
  { email: 'luca@studio.it', name: 'Luca Bianchi', region: 'EMEA' },
  { email: 'sara@team.co.uk', name: 'Sara Walker', region: 'EMEA' },
  { email: 'diego@empresa.mx', name: 'Diego Ortega', region: 'LATAM' },
  { email: 'haru@startup.jp', name: 'Haru Yamada', region: 'APAC' },
];

const RANDOM_CONTENT_TEMPLATES = [
  (s: string) => `${s}. Could you please help us out here?`,
  (s: string) => `${s} — happening repeatedly. This is unacceptable.`,
  (s: string) => `${s}. Whenever you have time, no rush.`,
  (s: string) => `${s}. Production is down! Critical.`,
  (s: string) => `${s}. We would really love to see this addressed.`,
  (s: string) => `${s}. Customer impact is high, please advise ASAP.`,
];

/**
 * Mock email/call receiver: generates one realistic communication and
 * passes it through the full ingestion pipeline.
 */
export function generateRandomTicket(): Ticket {
  const customer = pick(RANDOM_CUSTOMERS);
  const bucket = Math.random();
  let subject: string;
  if (bucket < 0.4) subject = pick(RANDOM_BUG_SUBJECTS);
  else if (bucket < 0.75) subject = pick(RANDOM_QUESTION_SUBJECTS);
  else subject = pick(SAMPLE_COMMUNICATIONS).subject;
  const content = pick(RANDOM_CONTENT_TEMPLATES)(subject);

  const raw: RawCommunication = {
    source: Math.random() < 0.8 ? 'email' : 'call',
    customerEmail: customer.email,
    customerName: customer.name,
    subject,
    content,
    metadata: { region: customer.region },
  };
  const comm = parseCommunication(raw);
  return createTicketFromCommunication(comm);
}

export function ingestEmail(input: {
  customerEmail: string;
  customerName?: string;
  subject: string;
  content: string;
  region?: string;
}): Ticket {
  const comm = parseCommunication({
    source: 'email',
    customerEmail: input.customerEmail,
    customerName: input.customerName,
    subject: input.subject,
    content: input.content,
    metadata: input.region ? { region: input.region } : {},
  });
  return createTicketFromCommunication(comm);
}

export function ingestCall(input: {
  customerEmail: string;
  customerName?: string;
  subject: string;
  transcript: string;
  region?: string;
}): Ticket {
  const comm = parseCommunication({
    source: 'call',
    customerEmail: input.customerEmail,
    customerName: input.customerName,
    subject: input.subject,
    content: input.transcript,
    metadata: input.region ? { region: input.region } : {},
  });
  return createTicketFromCommunication(comm);
}
