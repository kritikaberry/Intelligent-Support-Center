"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedTeamMembers = seedTeamMembers;
const stores_1 = require("../stores");
const team = [
    {
        id: 'sm-001',
        name: 'Ava Patel',
        email: 'ava@isc.support',
        expertise: ['Bug', 'Technical Issue'],
        regions: ['NA', 'Global'],
        currentWorkload: 0,
        maxWorkload: 12,
        available: true,
    },
    {
        id: 'sm-002',
        name: 'Marco Rossi',
        email: 'marco@isc.support',
        expertise: ['Bug', 'Technical Issue', 'Feature Request'],
        regions: ['EMEA', 'Global'],
        currentWorkload: 0,
        maxWorkload: 12,
        available: true,
    },
    {
        id: 'sm-003',
        name: 'Yuki Tanaka',
        email: 'yuki@isc.support',
        expertise: ['Question', 'Feature Request', 'Other'],
        regions: ['APAC', 'Global'],
        currentWorkload: 0,
        maxWorkload: 10,
        available: true,
    },
    {
        id: 'sm-004',
        name: 'Sofia Alvarez',
        email: 'sofia@isc.support',
        expertise: ['Billing', 'Question'],
        regions: ['LATAM', 'NA', 'Global'],
        currentWorkload: 0,
        maxWorkload: 10,
        available: true,
    },
    {
        id: 'sm-005',
        name: 'Liam O\u2019Connor',
        email: 'liam@isc.support',
        expertise: ['Bug', 'Technical Issue', 'Billing', 'Question', 'Feature Request', 'Other'],
        regions: ['Global', 'NA', 'EMEA', 'APAC', 'LATAM'],
        currentWorkload: 0,
        maxWorkload: 14,
        available: true,
    },
];
function seedTeamMembers() {
    for (const m of team)
        stores_1.store.teamMembers.set(m.id, { ...m });
}
//# sourceMappingURL=teamMembers.js.map