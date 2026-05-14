import { BugReport, FrictionScore, Ticket } from '../types';
import { store } from '../stores';
import { config } from '../utils/config';

const FEATURE_KEYWORDS: Record<string, string[]> = {
  Login: ['login', 'sign in', 'sign-in', 'password', 'mfa', '2fa'],
  Billing: ['billing', 'invoice', 'payment', 'charge', 'refund'],
  API: ['api', 'webhook', 'sdk', 'integration'],
  Mobile: ['mobile', 'ios', 'android'],
  Dashboard: ['dashboard', 'chart', 'graph', 'metric'],
  Search: ['search', 'filter', 'query'],
  Export: ['export', 'csv', 'download'],
  Notifications: ['notification', 'email', 'alert'],
};

export interface ExtractedBug {
  bugDescription: string;
  affectedFeature: string;
}

export function extractBugFromTicket(ticket: Ticket): ExtractedBug | null {
  if (ticket.category !== 'Bug') return null;
  const text = `${ticket.subject}\n${ticket.description}`.toLowerCase();
  let bestFeature = 'Unknown';
  let bestHits = 0;
  for (const [feature, keywords] of Object.entries(FEATURE_KEYWORDS)) {
    const hits = keywords.filter(k => text.includes(k)).length;
    if (hits > bestHits) {
      bestHits = hits;
      bestFeature = feature;
    }
  }
  // Description: short, deduplicated form of subject
  const description = ticket.subject.trim().slice(0, 120);
  return { bugDescription: description, affectedFeature: bestFeature };
}

export function recordBugReport(bug: ExtractedBug, ticket: Ticket): void {
  const key = `${bug.bugDescription.toLowerCase()}::${bug.affectedFeature}`;
  const existing = store.bugReports.get(key);
  if (existing) {
    existing.frequency += 1;
    existing.ticketIds.push(ticket.id);
    existing.lastReported = ticket.createdAt;
    existing.avgSentiment =
      (existing.avgSentiment * (existing.frequency - 1) + ticket.sentimentScore) /
      existing.frequency;
    existing.isCritical = isCriticalBug(key);
    store.bugReports.set(key, existing);
    return;
  }
  const report: BugReport = {
    key,
    bugDescription: bug.bugDescription,
    affectedFeature: bug.affectedFeature,
    frequency: 1,
    ticketIds: [ticket.id],
    firstReported: ticket.createdAt,
    lastReported: ticket.createdAt,
    isCritical: false,
    avgSentiment: ticket.sentimentScore,
  };
  store.bugReports.set(key, report);
}

function isCriticalBug(key: string): boolean {
  const sevenDaysAgo = Date.now() - 7 * 24 * 3600 * 1000;
  const report = store.bugReports.get(key);
  if (!report) return false;
  const recent = report.ticketIds.filter(id => {
    const t = store.tickets.get(id);
    return t && t.createdAt.getTime() >= sevenDaysAgo;
  }).length;
  return recent > config.criticalBugThreshold;
}

export function getTopBugs(limit = 10): BugReport[] {
  return Array.from(store.bugReports.values())
    .sort((a, b) => b.frequency - a.frequency)
    .slice(0, limit);
}

export function getNegativeSentimentByCategory(): Record<string, number> {
  const result: Record<string, number> = {};
  for (const t of store.getTickets()) {
    if (t.sentimentCategory !== 'Negative') continue;
    result[t.category] = (result[t.category] ?? 0) + 1;
  }
  return result;
}

export function getFrictionScores(): FrictionScore[] {
  // Group bug tickets by inferred feature
  const buckets = new Map<string, { count: number; sentimentSum: number }>();
  for (const report of store.bugReports.values()) {
    const bucket = buckets.get(report.affectedFeature) ?? { count: 0, sentimentSum: 0 };
    bucket.count += report.frequency;
    bucket.sentimentSum += report.avgSentiment * report.frequency;
    buckets.set(report.affectedFeature, bucket);
  }
  const out: FrictionScore[] = [];
  for (const [feature, { count, sentimentSum }] of buckets.entries()) {
    const avgSentiment = count ? sentimentSum / count : 0;
    // Friction score: more tickets and more negative sentiment → higher
    // Normalize sentiment to 0..1 (negative side) and combine with log-scaled volume.
    const negativity = Math.max(0, -avgSentiment); // 0..1
    const score = Math.round((Math.log10(1 + count) * (1 + negativity)) * 100) / 100;
    out.push({ feature, ticketCount: count, avgSentiment: Math.round(avgSentiment * 100) / 100, score });
  }
  return out.sort((a, b) => b.score - a.score);
}
