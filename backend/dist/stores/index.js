"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.store = void 0;
/**
 * In-memory store collection that stands in for Postgres / Redis / RabbitMQ.
 * Everything is held in arrays/maps so the system is usable end-to-end
 * without external infrastructure.
 */
class InMemoryStore {
    tickets = new Map();
    ticketEvents = [];
    teamMembers = new Map();
    trendData = [];
    featureLaunches = new Map();
    questionTopics = new Map();
    bugReports = new Map();
    notifications = [];
    // Cache replacement (Redis-like): metric counters
    cache = new Map();
    // Overflow queue for unroutable tickets
    overflowQueue = [];
    // Dead-letter queue for failed notifications
    deadLetterQueue = [];
    getTickets() {
        return Array.from(this.tickets.values());
    }
    getTeamMembers() {
        return Array.from(this.teamMembers.values());
    }
    getTrendData() {
        return this.trendData.slice();
    }
    getFeatureLaunches() {
        return Array.from(this.featureLaunches.values()).sort((a, b) => a.launchDate.getTime() - b.launchDate.getTime());
    }
    getQuestionTopics() {
        return Array.from(this.questionTopics.values());
    }
    getBugReports() {
        return Array.from(this.bugReports.values());
    }
    cacheGet(key) {
        const entry = this.cache.get(key);
        if (!entry)
            return undefined;
        if (entry.expiresAt && entry.expiresAt < Date.now()) {
            this.cache.delete(key);
            return undefined;
        }
        return entry.value;
    }
    cacheSet(key, value, ttlMs = 60_000) {
        this.cache.set(key, { value, expiresAt: Date.now() + ttlMs });
    }
    cacheInvalidate(prefix) {
        if (!prefix) {
            this.cache.clear();
            return;
        }
        for (const key of Array.from(this.cache.keys())) {
            if (key.startsWith(prefix))
                this.cache.delete(key);
        }
    }
}
exports.store = new InMemoryStore();
//# sourceMappingURL=index.js.map