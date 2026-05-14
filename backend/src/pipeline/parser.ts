import { v4 as uuid } from 'uuid';
import { CommunicationSource, SupportCommunication } from '../types';

export interface RawCommunication {
  source: CommunicationSource;
  customerEmail?: string;
  customerName?: string;
  subject?: string;
  content?: string;
  timestamp?: Date | string;
  metadata?: Record<string, unknown>;
}

/**
 * Normalize raw email/call inputs into a SupportCommunication.
 * Missing required fields are filled with defaults and the record is
 * flagged via metadata.needsReview = true so the support manager can revisit it.
 */
export function parseCommunication(raw: RawCommunication): SupportCommunication {
  const missing: string[] = [];

  const customerEmail =
    raw.customerEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.customerEmail)
      ? raw.customerEmail
      : (missing.push('customerEmail'), 'unknown@unknown.invalid');

  const subject =
    raw.subject && raw.subject.trim().length > 0
      ? raw.subject.trim()
      : (missing.push('subject'), '(no subject)');

  const content =
    raw.content && raw.content.trim().length > 0
      ? raw.content.trim()
      : (missing.push('content'), '(no content provided)');

  const timestamp = raw.timestamp ? new Date(raw.timestamp) : new Date();

  const metadata: Record<string, unknown> = { ...(raw.metadata ?? {}) };
  if (missing.length) {
    metadata.needsReview = true;
    metadata.missingFields = missing;
  }

  return {
    id: uuid(),
    source: raw.source,
    timestamp,
    customerEmail,
    customerName: raw.customerName,
    subject,
    content,
    metadata,
  };
}
