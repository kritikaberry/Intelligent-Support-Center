import { QuestionTopic, Ticket } from '../types';
import { store } from '../stores';
import { config } from '../utils/config';

interface TopicSeed {
  topic: string;
  keywords: string[];
}

const TOPIC_SEEDS: TopicSeed[] = [
  { topic: 'Login & Authentication', keywords: ['login', 'sign in', 'password', 'mfa', '2fa', 'reset password'] },
  { topic: 'Billing & Invoices', keywords: ['billing', 'invoice', 'charge', 'refund', 'payment'] },
  { topic: 'API Integration', keywords: ['api', 'webhook', 'integration', 'sdk', 'rate limit'] },
  { topic: 'Mobile App', keywords: ['mobile', 'ios', 'android', 'app store'] },
  { topic: 'Performance', keywords: ['slow', 'lag', 'timeout', 'latency', 'performance'] },
  { topic: 'Onboarding', keywords: ['setup', 'getting started', 'onboarding', 'install'] },
  { topic: 'Data Export', keywords: ['export', 'download', 'csv', 'report'] },
  { topic: 'Notifications', keywords: ['email notification', 'in-app notification', 'push'] },
  { topic: 'Account & Profile', keywords: ['profile', 'account', 'settings', 'preferences'] },
  { topic: 'Pricing & Plans', keywords: ['pricing', 'plan', 'upgrade', 'downgrade', 'subscription'] },
];

export function extractTopicsFromTicket(ticket: Ticket): TopicSeed[] {
  const text = `${ticket.subject}\n${ticket.description}`.toLowerCase();
  return TOPIC_SEEDS.filter(seed => seed.keywords.some(k => text.includes(k)));
}

export function recordQuestionTopic(seed: TopicSeed, ticket: Ticket): void {
  const existing = store.questionTopics.get(seed.topic);
  if (existing) {
    existing.frequency += 1;
    existing.lastSeen = ticket.createdAt;
    existing.isTrending = isTopicTrending(existing.topic);
    store.questionTopics.set(seed.topic, existing);
    return;
  }
  const topic: QuestionTopic = {
    topic: seed.topic,
    keywords: seed.keywords,
    frequency: 1,
    category: ticket.category,
    firstSeen: ticket.createdAt,
    lastSeen: ticket.createdAt,
    isTrending: false,
  };
  store.questionTopics.set(topic.topic, topic);
}

function isTopicTrending(topic: string): boolean {
  const sevenDaysAgo = Date.now() - 7 * 24 * 3600 * 1000;
  const count = store.getTickets().filter(t => {
    if (t.createdAt.getTime() < sevenDaysAgo) return false;
    const text = `${t.subject}\n${t.description}`.toLowerCase();
    const seed = TOPIC_SEEDS.find(s => s.topic === topic);
    if (!seed) return false;
    return seed.keywords.some(k => text.includes(k));
  }).length;
  return count > config.trendingTopicThreshold;
}

export function getTopTopics(opts: {
  limit?: number;
  period?: 'week' | 'month';
  category?: string;
}): Array<QuestionTopic & { recentCount: number }> {
  const limit = opts.limit ?? 10;
  const periodDays = opts.period === 'month' ? 30 : 7;
  const cutoff = Date.now() - periodDays * 24 * 3600 * 1000;
  const tickets = store.getTickets().filter(t => t.createdAt.getTime() >= cutoff);

  const result = Array.from(store.questionTopics.values()).map(topic => {
    const seed = TOPIC_SEEDS.find(s => s.topic === topic.topic);
    const recentCount = seed
      ? tickets.filter(t => {
          const text = `${t.subject}\n${t.description}`.toLowerCase();
          return seed.keywords.some(k => text.includes(k));
        }).length
      : 0;
    return { ...topic, recentCount };
  });
  const filtered = opts.category
    ? result.filter(t => t.category === opts.category)
    : result;
  return filtered
    .sort((a, b) => b.recentCount - a.recentCount || b.frequency - a.frequency)
    .slice(0, limit);
}
