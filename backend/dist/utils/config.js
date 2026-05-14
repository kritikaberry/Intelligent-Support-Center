"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.config = void 0;
const HOUR = 60 * 60 * 1000;
function num(name, fallback) {
    const v = process.env[name];
    if (!v)
        return fallback;
    const parsed = Number(v);
    return Number.isFinite(parsed) ? parsed : fallback;
}
exports.config = {
    port: num('PORT', 4000),
    slaByPriorityMs: {
        P1: num('SLA_P1_HOURS', 1) * HOUR,
        P2: num('SLA_P2_HOURS', 4) * HOUR,
        P3: num('SLA_P3_HOURS', 8) * HOUR,
        P4: num('SLA_P4_HOURS', 24) * HOUR,
    },
    staleHours: {
        sinceCreation: num('STALE_SINCE_CREATION_HOURS', 24),
        sinceLastReply: num('STALE_SINCE_LAST_REPLY_HOURS', 48),
    },
    followUpHours: num('FOLLOW_UP_HOURS', 72),
    staleScanIntervalMs: num('STALE_SCAN_INTERVAL_MS', 30_000),
    trendAggregateIntervalMs: num('TREND_AGGREGATE_INTERVAL_MS', 60_000),
    metricsPushIntervalMs: num('METRICS_PUSH_INTERVAL_MS', 5_000),
    triageTimeoutMs: num('TRIAGE_TIMEOUT_MS', 10_000),
    routingTimeoutMs: num('ROUTING_TIMEOUT_MS', 15_000),
    exportTimeoutMs: num('EXPORT_TIMEOUT_MS', 10_000),
    trendingTopicThreshold: num('TRENDING_TOPIC_THRESHOLD', 20),
    criticalBugThreshold: num('CRITICAL_BUG_THRESHOLD', 10),
    spikeRatio: num('SPIKE_RATIO', 1.5),
};
//# sourceMappingURL=config.js.map