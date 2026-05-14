"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createFeatureLaunch = createFeatureLaunch;
exports.listFeatureLaunches = listFeatureLaunches;
exports.getLaunchImpact = getLaunchImpact;
const uuid_1 = require("uuid");
const stores_1 = require("../stores");
const DAY = 24 * 60 * 60 * 1000;
function createFeatureLaunch(input) {
    const launch = {
        id: (0, uuid_1.v4)(),
        name: input.name,
        launchDate: new Date(input.launchDate),
        description: input.description ?? '',
        affectedFeatures: input.affectedFeatures ?? [],
    };
    stores_1.store.featureLaunches.set(launch.id, launch);
    return launch;
}
function listFeatureLaunches() {
    return stores_1.store.getFeatureLaunches();
}
function getLaunchImpact(id) {
    const launch = stores_1.store.featureLaunches.get(id);
    if (!launch)
        return undefined;
    const start = launch.launchDate.getTime();
    const before = stores_1.store
        .getTickets()
        .filter(t => t.createdAt.getTime() >= start - 7 * DAY && t.createdAt.getTime() < start);
    const after = stores_1.store
        .getTickets()
        .filter(t => t.createdAt.getTime() >= start && t.createdAt.getTime() < start + 7 * DAY);
    const volumeBefore = before.length;
    const volumeAfter = after.length;
    const delta = volumeAfter - volumeBefore;
    const percentageChange = volumeBefore === 0 ? (volumeAfter === 0 ? 0 : 100) : Math.round(((volumeAfter - volumeBefore) / volumeBefore) * 1000) / 10;
    const byCat = new Map();
    for (const t of after)
        byCat.set(t.category, (byCat.get(t.category) ?? 0) + 1);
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
//# sourceMappingURL=launchService.js.map