import {
  Priority,
  SentimentCategory,
  SupportCommunication,
  TicketCategory,
  TriageResult,
  UrgencyLevel,
} from '../types';
import { analyzeSentiment } from './sentiment';
import { detectUrgency } from './urgency';

const CATEGORY_KEYWORDS: Record<TicketCategory, string[]> = {
  Bug: ['bug', 'crash', 'broken', 'error', 'not working', 'glitch', 'exception', 'stack trace'],
  'Feature Request': ['feature request', 'would love', 'wish', 'could you add', 'please add', 'suggestion'],
  Question: ['how do', 'how can', 'where is', 'what is', 'question', 'documentation', 'docs'],
  'Technical Issue': ['integration', 'api', 'webhook', 'sdk', 'install', 'setup', 'configuration', 'config'],
  Billing: ['billing', 'invoice', 'payment', 'charge', 'refund', 'subscription', 'plan', 'pricing'],
  Other: [],
};

const EMAIL_REGION_MAP: Array<{ pattern: RegExp; region: string }> = [
  { pattern: /\.uk$|\.eu$|\.de$|\.fr$|\.it$|\.es$|\.nl$|\.se$|\.no$/, region: 'EMEA' },
  { pattern: /\.in$|\.jp$|\.cn$|\.au$|\.sg$|\.kr$/, region: 'APAC' },
  { pattern: /\.br$|\.mx$|\.ar$|\.cl$/, region: 'LATAM' },
  { pattern: /\.com$|\.io$|\.net$|\.us$|\.org$|\.co$/, region: 'NA' },
];

function classifyCategory(text: string): TicketCategory {
  const lc = text.toLowerCase();
  let best: { cat: TicketCategory; score: number } = { cat: 'Other', score: 0 };
  for (const cat of Object.keys(CATEGORY_KEYWORDS) as TicketCategory[]) {
    const score = CATEGORY_KEYWORDS[cat].reduce(
      (acc, kw) => acc + (lc.includes(kw) ? 1 : 0),
      0
    );
    if (score > best.score) best = { cat, score };
  }
  return best.score === 0 ? 'Other' : best.cat;
}

function classifyRegion(communication: SupportCommunication): string {
  const meta = communication.metadata || {};
  const declared = typeof meta.region === 'string' ? meta.region : undefined;
  if (declared) return declared;
  const email = communication.customerEmail.toLowerCase();
  for (const { pattern, region } of EMAIL_REGION_MAP) {
    if (pattern.test(email)) return region;
  }
  return 'Global';
}

export function computePriority(
  urgency: UrgencyLevel,
  sentiment: SentimentCategory
): Priority {
  if (urgency === 'Critical') return 'P1';
  if (urgency === 'High') return 'P2';
  // Medium urgency + Negative sentiment → P3
  if (urgency === 'Medium' && sentiment === 'Negative') return 'P3';
  if (urgency === 'Medium') return 'P4';
  // Low urgency falls to P4 unless the customer is upset
  if (sentiment === 'Negative') return 'P3';
  return 'P4';
}

/**
 * Triage a parsed support communication. Pure function — no IO.
 */
export function triageCommunication(communication: SupportCommunication): TriageResult {
  const text = `${communication.subject}\n${communication.content}`;
  let needsReview = Boolean(communication.metadata?.needsReview);

  let sentiment;
  try {
    sentiment = analyzeSentiment(text);
  } catch {
    sentiment = { score: 0, category: 'Neutral' as SentimentCategory };
    needsReview = true;
  }

  let urgency: UrgencyLevel = 'Medium';
  try {
    urgency = detectUrgency(text);
  } catch {
    needsReview = true;
  }

  let category: TicketCategory = 'Other';
  try {
    category = classifyCategory(text);
  } catch {
    needsReview = true;
  }
  if (category === 'Other') needsReview = true;

  let region = 'Global';
  try {
    region = classifyRegion(communication);
  } catch {
    needsReview = true;
  }

  const priority = computePriority(urgency, sentiment.category);

  return {
    sentimentScore: sentiment.score,
    sentimentCategory: sentiment.category,
    urgencyLevel: urgency,
    priority,
    category,
    region,
    needsReview,
  };
}
