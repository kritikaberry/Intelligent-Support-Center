"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.exportVolumeCsv = exportVolumeCsv;
exports.exportTopicsCsv = exportTopicsCsv;
exports.exportBugsCsv = exportBugsCsv;
const trendService_1 = require("./trendService");
const bugService_1 = require("./bugService");
const topicService_1 = require("./topicService");
function escape(value) {
    if (value === null || value === undefined)
        return '';
    const s = String(value);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
        return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
}
function rowsToCsv(headers, rows) {
    const head = headers.join(',');
    const body = rows.map(r => headers.map(h => escape(r[h])).join(',')).join('\n');
    return `${head}\n${body}\n`;
}
function exportVolumeCsv(opts = {}) {
    const points = (0, trendService_1.getVolumeTrend)(opts);
    return rowsToCsv(['timestamp', 'granularity', 'metric', 'value', 'category', 'region', 'isSpike'], points.map(p => ({
        timestamp: p.timestamp.toISOString(),
        granularity: p.granularity,
        metric: p.metric,
        value: p.value,
        category: p.dimensions.category ?? '',
        region: p.dimensions.region ?? '',
        isSpike: p.isSpike ? 'true' : 'false',
    })));
}
function exportTopicsCsv(opts = {}) {
    const topics = (0, topicService_1.getTopTopics)({ limit: 100, ...opts });
    return rowsToCsv(['topic', 'category', 'frequency', 'recentCount', 'firstSeen', 'lastSeen', 'isTrending'], topics.map(t => ({
        topic: t.topic,
        category: t.category,
        frequency: t.frequency,
        recentCount: t.recentCount,
        firstSeen: t.firstSeen.toISOString(),
        lastSeen: t.lastSeen.toISOString(),
        isTrending: t.isTrending ? 'true' : 'false',
    })));
}
function exportBugsCsv() {
    const bugs = (0, bugService_1.getTopBugs)(100);
    return rowsToCsv(['bugDescription', 'affectedFeature', 'frequency', 'isCritical', 'avgSentiment', 'firstReported', 'lastReported'], bugs.map(b => ({
        bugDescription: b.bugDescription,
        affectedFeature: b.affectedFeature,
        frequency: b.frequency,
        isCritical: b.isCritical ? 'true' : 'false',
        avgSentiment: b.avgSentiment,
        firstReported: b.firstReported.toISOString(),
        lastReported: b.lastReported.toISOString(),
    })));
}
//# sourceMappingURL=exportService.js.map