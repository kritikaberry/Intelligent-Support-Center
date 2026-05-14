"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.routeTicket = routeTicket;
exports.releaseAssignment = releaseAssignment;
const stores_1 = require("../stores");
/**
 * Pick the best available support member for a ticket.
 * 1. Filter by available + has expertise in ticket.category + serves ticket.region
 * 2. Among those, pick the one with the lowest currentWorkload (with capacity)
 * 3. If none, fall back to anyone with expertise (ignore region)
 * 4. If still none, overflow queue.
 */
function routeTicket(ticket) {
    const members = stores_1.store.getTeamMembers();
    const fullyMatched = members.filter(m => m.available &&
        m.currentWorkload < m.maxWorkload &&
        m.expertise.includes(ticket.category) &&
        m.regions.includes(ticket.region));
    let candidates = fullyMatched;
    let reason = 'matched on category + region';
    if (candidates.length === 0) {
        candidates = members.filter(m => m.available &&
            m.currentWorkload < m.maxWorkload &&
            m.expertise.includes(ticket.category));
        reason = 'matched on category (region fallback)';
    }
    if (candidates.length === 0) {
        candidates = members.filter(m => m.available && m.currentWorkload < m.maxWorkload);
        reason = 'general fallback';
    }
    if (candidates.length === 0) {
        stores_1.store.overflowQueue.push(ticket.id);
        return { overflow: true, reason: 'no available members; routed to overflow queue' };
    }
    candidates.sort((a, b) => a.currentWorkload - b.currentWorkload);
    const choice = candidates[0];
    choice.currentWorkload += 1;
    stores_1.store.teamMembers.set(choice.id, choice);
    return {
        overflow: false,
        reason,
        assignment: {
            supportMemberId: choice.id,
            assignedAt: new Date(),
            reason,
        },
    };
}
function releaseAssignment(member) {
    if (member.currentWorkload > 0) {
        member.currentWorkload -= 1;
        stores_1.store.teamMembers.set(member.id, member);
    }
}
//# sourceMappingURL=routing.js.map