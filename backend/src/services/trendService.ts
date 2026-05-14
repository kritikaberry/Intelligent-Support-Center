import { TicketCategory, TrendDataPoint } from '../types';
import { store } from '../stores';
import { config } from '../utils/config';

const DAY = 24 * 60 * 60 * 1000;

function dayKey(d: Date): string {
  const c = new Date(d);
  c.setHours(0, 0, 0, 0);
  return c.toISOString();
}

function startOfWeek(d: Date): Date {
  const c = new Date(d);
  c.setHours(0, 0, 0, 0);
  c.setDate(c.getDate() - c.getDay());
  return c;
}

export interface VolumeTrendOptions {
  granularity?: 'day' | 'week';
  category?: TicketCategory;
  region?: string;
  rangeDays?: number; // for day, default 30; for week, default 84
}

export function getVolumeTrend(opts: VolumeTrendOptions = {}): TrendDataPoint[] {
  const granularity = opts.granularity ?? 'day';
  const rangeDays = opts.rangeDays ?? (granularity === 'day' ? 30 : 84);
  const now = new Date();
  const cutoff = new Date(now.getTime() - rangeDays * DAY);

  const tickets = store
    .getTickets()
    .filter(t => t.createdAt >= cutoff)
    .filter(t => (opts.category ? t.category === opts.category : true))
    .filter(t => (opts.region ? t.region === opts.region : true));

  const buckets = new Map<string, number>();

  // Pre-fill empty buckets for the entire window
  if (granularity === 'day') {
    for (let i = 0; i < rangeDays; i++) {
      const d = new Date(now.getTime() - i * DAY);
      buckets.set(dayKey(d), 0);
    }
  } else {
    let cursor = startOfWeek(now);
    while (cursor >= cutoff) {
      buckets.set(cursor.toISOString(), 0);
      cursor = new Date(cursor.getTime() - 7 * DAY);
    }
  }

  for (const t of tickets) {
    const key = granularity === 'day' ? dayKey(t.createdAt) : startOfWeek(t.createdAt).toISOString();
    buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }

  const ordered = Array.from(buckets.entries())
    .map(([ts, count]) => ({ ts: new Date(ts), count }))
    .sort((a, b) => a.ts.getTime() - b.ts.getTime());

  // Spike detection: only meaningful for daily granularity
  const points: TrendDataPoint[] = ordered.map((p, i) => {
    let isSpike = false;
    if (granularity === 'day' && i >= 7) {
      const prev7 = ordered.slice(i - 7, i).map(x => x.count);
      const avg = prev7.reduce((a, b) => a + b, 0) / 7;
      if (avg > 0 && p.count > avg * config.spikeRatio) isSpike = true;
    }
    return {
      timestamp: p.ts,
      granularity,
      metric: 'tickets_created',
      value: p.count,
      dimensions: {
        ...(opts.category ? { category: opts.category } : {}),
        ...(opts.region ? { region: opts.region } : {}),
      },
      isSpike,
    };
  });

  return points;
}
