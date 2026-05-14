"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractTopicsFromTicket = extractTopicsFromTicket;
exports.recordQuestionTopic = recordQuestionTopic;
exports.getTopTopics = getTopTopics;
const stores_1 = require("../stores");
const config_1 = require("../utils/config");
const TOPIC_SEEDS = [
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
function extractTopicsFromTicket(ticket) {
    const text = `${ticket.subject}\n${ticket.description}`.toLowerCase();
    return TOPIC_SEEDS.filter(seed => seed.keywords.some(k => text.includes(k)));
}
function recordQuestionTopic(seed, ticket) {
    const existing = stores_1.store.questionTopics.get(seed.topic);
    if (existing) {
        existing.frequency += 1;
        existing.lastSeen = ticket.createdAt;
        existing.isTrending = isTopicTrending(existing.topic);
        stores_1.store.questionTopics.set(seed.topic, existing);
        return;
    }
    const topic = {
        topic: seed.topic,
        keywords: seed.keywords,
        frequency: 1,
        category: ticket.category,
        firstSeen: ticket.createdAt,
        lastSeen: ticket.createdAt,
        isTrending: false,
    };
    stores_1.store.questionTopics.set(topic.topic, topic);
}
function isTopicTrending(topic) {
    const sevenDaysAgo = Date.now() - 7 * 24 * 3600 * 1000;
    const count = stores_1.store.getTickets().filter(t => {
        if (t.createdAt.getTime() < sevenDaysAgo)
            return false;
        const text = `${t.subject}\n${t.description}`.toLowerCase();
        const seed = TOPIC_SEEDS.find(s => s.topic === topic);
        if (!seed)
            return false;
        return seed.keywords.some(k => text.includes(k));
    }).length;
    return count > config_1.config.trendingTopicThreshold;
}
function getTopTopics(opts) {
    const limit = opts.limit ?? 10;
    const periodDays = opts.period === 'month' ? 30 : 7;
    const cutoff = Date.now() - periodDays * 24 * 3600 * 1000;
    const tickets = stores_1.store.getTickets().filter(t => t.createdAt.getTime() >= cutoff);
    const result = Array.from(stores_1.store.questionTopics.values()).map(topic => {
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
//# sourceMappingURL=topicService.js.map