import { v4 as uuid } from 'uuid';
import { FeatureLaunch, FeatureLaunchImpact, TicketCategory } from '../types';
import { store } from '../stores';

const DAY = 24 * 60 * 60 * 1000;

export function createFeatureLaunch(input: {
  name: string;
  launchDate: Date | string;
  description?: string;
  affectedFeatures?: string[];
}): FeatureLaunch {
  const launch: FeatureLaunch = {
    id: uuid(),
    name: input.name,
    launchDate: new Date(input.launchDate),
    description: input.description ?? '',
    affectedFeatures: input.affectedFeatures ?? [],
  };
  store.featureLaunches.set(launch.id, launch);
  return launch;
}

export function listFeatureLaunches(): FeatureLaunch[] {
  return store.getFeatureLaunches();
}

export function getLaunchImpact(id: string): FeatureLaunchImpact | undefined {
  const launch = store.featureLaunches.get(id);
  if (!launch) return undefined;
  const start = launch.launchDate.getTime();
  const before = store
    .getTickets()
    .filter(t => t.createdAt.getTime() >= start - 7 * DAY && t.createdAt.getTime() < start);
  const after = store
    .getTickets()
    .filter(t => t.createdAt.getTime() >= start && t.createdAt.getTime() < start + 7 * DAY);
  const volumeBefore = before.length;
  const volumeAfter = after.length;
  const delta = volumeAfter - volumeBefore;
  const percentageChange = volumeBefore === 0 ? (volumeAfter === 0 ? 0 : 100) : Math.round(((volumeAfter - volumeBefore) / volumeBefore) * 1000) / 10;

  const byCat = new Map<TicketCategory, number>();
  for (const t of after) byCat.set(t.category, (byCat.get(t.category) ?? 0) + 1);
  const topCategories = Array.from(byCat.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([category, count]) => ({ category, count }));

  return {
    launch,
    volumeBefore,
    volumeAfter,
    delta,
    percentageChange,
    topCategories,
  };
}
