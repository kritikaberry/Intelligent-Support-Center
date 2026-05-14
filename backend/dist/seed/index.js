"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedTeamMembers = void 0;
exports.runSeed = runSeed;
const stores_1 = require("../stores");
const ticketService_1 = require("../services/ticketService");
const parser_1 = require("../pipeline/parser");
const teamMembers_1 = require("./teamMembers");
Object.defineProperty(exports, "seedTeamMembers", { enumerable: true, get: function () { return teamMembers_1.seedTeamMembers; } });
const communications_1 = require("./communications");
const launchService_1 = require("../services/launchService");
const triage_1 = require("../pipeline/triage");
const uuid_1 = require("uuid");
const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;
function randomChoice(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}
function pickEmailDomain() {
    const samples = [
        { email: 'sam@acme.com', name: 'Sam Lee' },
        { email: 'mira@kraken.in', name: 'Mira Joshi' },
        { email: 'felix@studio.de', name: 'Felix Hoffmann' },
        { email: 'kara@biz.fr', name: 'Kara Lefevre' },
        { email: 'dora@startup.co.uk', name: 'Dora Reed' },
        { email: 'pablo@empresa.mx', name: 'Pablo Ruiz' },
        { email: 'misha@cool.io', name: 'Misha Kovac' },
    ];
    return randomChoice(samples);
}
/**
 * Backfill the past N days with realistic ticket history.
 * Some tickets are closed (so SLA + response/resolution times have data),
 * some still pending or active. A spike is injected post a fake launch.
 */
function seedHistoricalTickets() {
    const now = Date.now();
    const total = 220;
    for (let i = 0; i < total; i++) {
        const ageDays = Math.random() * 28; // last 28 days
        const createdAt = new Date(now - ageDays * DAY - Math.random() * HOUR * 12);
        const bias = Math.random();
        let subject;
        let content;
        let sourceEmail;
        if (bias < 0.35) {
            subject = randomChoice(communications_1.RANDOM_BUG_SUBJECTS);
            content = `${subject}. The issue happens consistently and is impacting our team. Please look into it.`;
            sourceEmail = pickEmailDomain();
        }
        else if (bias < 0.6) {
            subject = randomChoice(communications_1.RANDOM_QUESTION_SUBJECTS);
            content = `${subject} — happy for any pointers when you have time, no rush.`;
            sourceEmail = pickEmailDomain();
        }
        else {
            const sample = randomChoice(communications_1.SAMPLE_COMMUNICATIONS);
            subject = sample.subject;
            content = sample.content;
            sourceEmail = { email: sample.customerEmail, name: sample.customerName };
        }
        // Inject a spike around 10–12 days ago
        if (ageDays > 10 && ageDays < 12 && Math.random() < 0.6) {
            subject = `Dashboard chart not rendering after upgrade #${i}`;
            content = 'Bug after the new release — charts are not rendering on the dashboard. Several teammates report the same problem.';
        }
        const communication = (0, parser_1.parseCommunication)({
            source: Math.random() < 0.85 ? 'email' : 'call',
            customerEmail: sourceEmail.email,
            customerName: sourceEmail.name,
            subject,
            content,
            timestamp: createdAt,
        });
        const triage = (0, triage_1.triageCommunication)(communication);
        const ticket = {
            id: (0, uuid_1.v4)(),
            createdAt,
            updatedAt: createdAt,
            customerEmail: communication.customerEmail,
            customerName: communication.customerName,
            subject: communication.subject,
            description: communication.content,
            communicationSource: communication.source,
            sentimentScore: triage.sentimentScore,
            sentimentCategory: triage.sentimentCategory,
            urgencyLevel: triage.urgencyLevel,
            priority: triage.priority,
            category: triage.category,
            region: triage.region,
            status: 'active',
            isStale: false,
            needsFollowUp: false,
            slaDeadline: (0, ticketService_1.computeSlaDeadline)(createdAt, triage.priority),
            tags: [],
            relatedTickets: [],
            needsReview: triage.needsReview,
        };
        stores_1.store.tickets.set(ticket.id, ticket);
        (0, ticketService_1.recordEvent)(ticket.id, 'created');
        // Assign to a member round-robin by category match
        const candidates = stores_1.store
            .getTeamMembers()
            .filter(m => m.expertise.includes(ticket.category) && m.available);
        const member = candidates.length ? candidates[i % candidates.length] : null;
        if (member && member.currentWorkload < member.maxWorkload) {
            ticket.assignedTo = member.id;
            ticket.assignedAt = new Date(createdAt.getTime() + Math.random() * HOUR);
            member.currentWorkload += 1;
            stores_1.store.teamMembers.set(member.id, member);
            (0, ticketService_1.recordEvent)(ticket.id, 'assigned', 'system', member.id);
        }
        // Lifecycle: some tickets get responses + close
        const roll = Math.random();
        if (ageDays > 1.5 && roll < 0.7) {
            // Has a support response
            const responseAt = new Date(createdAt.getTime() + Math.random() * HOUR * 6);
            ticket.lastResponseAt = responseAt;
            ticket.responseTime = responseAt.getTime() - ticket.createdAt.getTime();
            ticket.status = 'pending_reply';
            (0, ticketService_1.recordEvent)(ticket.id, 'responded', 'support_member', ticket.assignedTo, { at: responseAt });
            if (roll < 0.55) {
                // And a customer reply + close
                const replyAt = new Date(responseAt.getTime() + Math.random() * HOUR * 8);
                ticket.lastCustomerReplyAt = replyAt;
                (0, ticketService_1.recordEvent)(ticket.id, 'customer_replied', 'customer');
                const closedAt = new Date(replyAt.getTime() + Math.random() * HOUR * 12);
                ticket.closedAt = closedAt;
                ticket.status = 'closed';
                ticket.slaMet = closedAt <= ticket.slaDeadline;
                ticket.resolutionTime = closedAt.getTime() - ticket.createdAt.getTime();
                (0, ticketService_1.recordEvent)(ticket.id, 'closed', 'support_member', ticket.assignedTo);
                if (ticket.assignedTo) {
                    const m = stores_1.store.teamMembers.get(ticket.assignedTo);
                    if (m && m.currentWorkload > 0) {
                        m.currentWorkload -= 1;
                        stores_1.store.teamMembers.set(m.id, m);
                    }
                }
            }
        }
        ticket.updatedAt = new Date();
        stores_1.store.tickets.set(ticket.id, ticket);
    }
}
function seedLaunches() {
    const now = new Date();
    (0, launchService_1.createFeatureLaunch)({
        name: 'New Dashboard 2.0',
        launchDate: new Date(now.getTime() - 12 * DAY),
        description: 'Major redesign of the customer-facing analytics dashboard.',
        affectedFeatures: ['Dashboard', 'Charts', 'Export'],
    });
    (0, launchService_1.createFeatureLaunch)({
        name: 'Webhook Retry Policy',
        launchDate: new Date(now.getTime() - 5 * DAY),
        description: 'New retry/backoff policy for outbound webhooks.',
        affectedFeatures: ['API', 'Webhooks'],
    });
}
function seedLiveSamples() {
    // Push the curated samples through the full live pipeline so events/notifications fire
    for (const sample of communications_1.SAMPLE_COMMUNICATIONS) {
        const comm = (0, parser_1.parseCommunication)({
            source: sample.source,
            customerEmail: sample.customerEmail,
            customerName: sample.customerName,
            subject: sample.subject,
            content: sample.content,
            timestamp: new Date(),
        });
        (0, ticketService_1.createTicketFromCommunication)(comm);
    }
}
function runSeed() {
    if (stores_1.store.teamMembers.size > 0)
        return; // already seeded
    (0, teamMembers_1.seedTeamMembers)();
    seedHistoricalTickets();
    seedLaunches();
    seedLiveSamples();
}
//# sourceMappingURL=index.js.map