import { getVolumeTrend, VolumeTrendOptions } from './trendService';
import { getTopBugs } from './bugService';
import { getTopTopics } from './topicService';

function escape(value: unknown): string {
  if (value === null || value === undefined) return '';
  const s = String(value);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function rowsToCsv(headers: string[], rows: Array<Record<string, unknown>>): string {
  const head = headers.join(',');
  const body = rows.map(r => headers.map(h => escape(r[h])).join(',')).join('\n');
  return `${head}\n${body}\n`;
}

export function exportVolumeCsv(opts: VolumeTrendOptions = {}): string {
  const points = getVolumeTrend(opts);
  return rowsToCsv(['timestamp', 'granularity', 'metric', 'value', 'category', 'region', 'isSpike'],
    points.map(p => ({
      timestamp: p.timestamp.toISOString(),
      granularity: p.granularity,
      metric: p.metric,
      value: p.value,
      category: p.dimensions.category ?? '',
      region: p.dimensions.region ?? '',
      isSpike: p.isSpike ? 'true' : 'false',
    }))
  );
}

export function exportTopicsCsv(opts: { period?: 'week' | 'month'; category?: string } = {}): string {
  const topics = getTopTopics({ limit: 100, ...opts });
  return rowsToCsv(['topic', 'category', 'frequency', 'recentCount', 'firstSeen', 'lastSeen', 'isTrending'],
    topics.map(t => ({
      topic: t.topic,
      category: t.category,
      frequency: t.frequency,
      recentCount: t.recentCount,
      firstSeen: t.firstSeen.toISOString(),
      lastSeen: t.lastSeen.toISOString(),
      isTrending: t.isTrending ? 'true' : 'false',
    }))
  );
}

export function exportBugsCsv(): string {
  const bugs = getTopBugs(100);
  return rowsToCsv(['bugDescription', 'affectedFeature', 'frequency', 'isCritical', 'avgSentiment', 'firstReported', 'lastReported'],
    bugs.map(b => ({
      bugDescription: b.bugDescription,
      affectedFeature: b.affectedFeature,
      frequency: b.frequency,
      isCritical: b.isCritical ? 'true' : 'false',
      avgSentiment: b.avgSentiment,
      firstReported: b.firstReported.toISOString(),
      lastReported: b.lastReported.toISOString(),
    }))
  );
}
