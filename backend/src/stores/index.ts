import {
  BugReport,
  FeatureLaunch,
  Notification,
  QuestionTopic,
  SupportTeamMember,
  Ticket,
  TicketEvent,
  TrendDataPoint,
} from '../types';

/**
 * In-memory store collection that stands in for Postgres / Redis / RabbitMQ.
 * Everything is held in arrays/maps so the system is usable end-to-end
 * without external infrastructure.
 */
class InMemoryStore {
  tickets = new Map<string, Ticket>();
  ticketEvents: TicketEvent[] = [];
  teamMembers = new Map<string, SupportTeamMember>();
  trendData: TrendDataPoint[] = [];
  featureLaunches = new Map<string, FeatureLaunch>();
  questionTopics = new Map<string, QuestionTopic>();
  bugReports = new Map<string, BugReport>();
  notifications: Notification[] = [];

  // Cache replacement (Redis-like): metric counters
  cache = new Map<string, { value: unknown; expiresAt: number }>();

  // Overflow queue for unroutable tickets
  overflowQueue: string[] = [];

  // Dead-letter queue for failed notifications
  deadLetterQueue: Notification[] = [];

  getTickets(): Ticket[] {
    return Array.from(this.tickets.values());
  }

  getTeamMembers(): SupportTeamMember[] {
    return Array.from(this.teamMembers.values());
  }

  getTrendData(): TrendDataPoint[] {
    return this.trendData.slice();
  }

  getFeatureLaunches(): FeatureLaunch[] {
    return Array.from(this.featureLaunches.values()).sort(
      (a, b) => a.launchDate.getTime() - b.launchDate.getTime()
    );
  }

  getQuestionTopics(): QuestionTopic[] {
    return Array.from(this.questionTopics.values());
  }

  getBugReports(): BugReport[] {
    return Array.from(this.bugReports.values());
  }

  cacheGet<T>(key: string): T | undefined {
    const entry = this.cache.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt && entry.expiresAt < Date.now()) {
      this.cache.delete(key);
      return undefined;
    }
    return entry.value as T;
  }

  cacheSet<T>(key: string, value: T, ttlMs = 60_000): void {
    this.cache.set(key, { value, expiresAt: Date.now() + ttlMs });
  }

  cacheInvalidate(prefix?: string): void {
    if (!prefix) {
      this.cache.clear();
      return;
    }
    for (const key of Array.from(this.cache.keys())) {
      if (key.startsWith(prefix)) this.cache.delete(key);
    }
  }
}

export const store = new InMemoryStore();
