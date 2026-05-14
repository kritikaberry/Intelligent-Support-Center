"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.router = void 0;
const express_1 = require("express");
const stores_1 = require("../stores");
const auth_1 = require("./auth");
const metricsService_1 = require("../services/metricsService");
const trendService_1 = require("../services/trendService");
const launchService_1 = require("../services/launchService");
const topicService_1 = require("../services/topicService");
const bugService_1 = require("../services/bugService");
const exportService_1 = require("../services/exportService");
const notificationService_1 = require("../services/notificationService");
const mockReceivers_1 = require("../services/mockReceivers");
const ticketService_1 = require("../services/ticketService");
const staleScanner_1 = require("../services/staleScanner");
exports.router = (0, express_1.Router)();
exports.router.post('/auth/login', (req, res) => {
    const { username, password } = req.body ?? {};
    if (!username || !password) {
        res.status(400).json({ error: 'username and password required' });
        return;
    }
    const user = auth_1.DEMO_USERS[username];
    if (!user || password !== 'demo') {
        res.status(401).json({ error: 'invalid credentials. Try manager/demo or agent/demo.' });
        return;
    }
    res.json({ user, token: (0, auth_1.makeToken)(user) });
});
exports.router.get('/auth/me', auth_1.requireAuth, (req, res) => {
    res.json({ user: req.user });
});
exports.router.get('/metrics/realtime', auth_1.requireAuth, (_req, res) => {
    res.json((0, metricsService_1.getRealTimeMetrics)());
});
exports.router.get('/tickets', auth_1.requireAuth, (req, res) => {
    const status = req.query.status;
    const category = req.query.category;
    const region = req.query.region;
    const limit = Number(req.query.limit ?? 200);
    let tickets = stores_1.store.getTickets();
    if (status)
        tickets = tickets.filter(t => t.status === status);
    if (category)
        tickets = tickets.filter(t => t.category === category);
    if (region)
        tickets = tickets.filter(t => t.region === region);
    tickets = tickets
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, limit);
    res.json(tickets);
});
exports.router.get('/tickets/:id', auth_1.requireAuth, (req, res) => {
    const ticket = stores_1.store.tickets.get(req.params.id);
    if (!ticket) {
        res.status(404).json({ error: 'ticket not found' });
        return;
    }
    const events = stores_1.store.ticketEvents
        .filter(e => e.ticketId === ticket.id)
        .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
    res.json({ ticket, events });
});
exports.router.post('/tickets/:id/respond', auth_1.requireAuth, (req, res) => {
    const ticket = (0, ticketService_1.recordSupportResponse)(req.params.id, req.user.id);
    if (!ticket) {
        res.status(404).json({ error: 'ticket not found' });
        return;
    }
    res.json(ticket);
});
exports.router.post('/tickets/:id/customer-reply', auth_1.requireAuth, (req, res) => {
    const ticket = (0, ticketService_1.recordCustomerReply)(req.params.id);
    if (!ticket) {
        res.status(404).json({ error: 'ticket not found' });
        return;
    }
    res.json(ticket);
});
exports.router.post('/tickets/:id/close', auth_1.requireAuth, (req, res) => {
    const ticket = (0, ticketService_1.transitionStatus)(req.params.id, 'closed', req.user.id, 'support_member');
    if (!ticket) {
        res.status(404).json({ error: 'ticket not found' });
        return;
    }
    res.json(ticket);
});
exports.router.get('/stale-tickets', auth_1.requireAuth, (_req, res) => {
    res.json((0, metricsService_1.getStaleTickets)());
});
exports.router.get('/pending-reply', auth_1.requireAuth, (_req, res) => {
    res.json((0, metricsService_1.getPendingReplyTickets)());
});
exports.router.get('/trends/volume', auth_1.requireAuth, (req, res) => {
    const granularity = req.query.granularity ?? 'day';
    const category = req.query.category;
    const region = req.query.region;
    const rangeDays = req.query.rangeDays ? Number(req.query.rangeDays) : undefined;
    res.json((0, trendService_1.getVolumeTrend)({
        granularity,
        category: category,
        region,
        rangeDays,
    }));
});
exports.router.get('/launches', auth_1.requireAuth, (_req, res) => {
    res.json((0, launchService_1.listFeatureLaunches)());
});
exports.router.post('/launches', auth_1.requireAuth, (req, res) => {
    const { name, launchDate, description, affectedFeatures } = req.body ?? {};
    if (!name || !launchDate) {
        res.status(400).json({ error: 'name and launchDate required' });
        return;
    }
    const launch = (0, launchService_1.createFeatureLaunch)({ name, launchDate, description, affectedFeatures });
    res.status(201).json(launch);
});
exports.router.get('/launches/:id/impact', auth_1.requireAuth, (req, res) => {
    const impact = (0, launchService_1.getLaunchImpact)(req.params.id);
    if (!impact) {
        res.status(404).json({ error: 'launch not found' });
        return;
    }
    res.json(impact);
});
exports.router.get('/topics', auth_1.requireAuth, (req, res) => {
    const period = req.query.period ?? 'week';
    const category = req.query.category;
    const limit = Number(req.query.limit ?? 10);
    res.json((0, topicService_1.getTopTopics)({ limit, period, category }));
});
exports.router.get('/bugs', auth_1.requireAuth, (req, res) => {
    const limit = Number(req.query.limit ?? 10);
    res.json((0, bugService_1.getTopBugs)(limit));
});
exports.router.get('/friction', auth_1.requireAuth, (_req, res) => {
    res.json({
        scores: (0, bugService_1.getFrictionScores)(),
        negativeByCategory: (0, bugService_1.getNegativeSentimentByCategory)(),
    });
});
exports.router.get('/team', auth_1.requireAuth, (_req, res) => {
    res.json(stores_1.store.getTeamMembers());
});
exports.router.get('/notifications', auth_1.requireAuth, (req, res) => {
    const user = req.user;
    // Managers see all, agents only their own
    if (user.role === 'support_manager') {
        res.json((0, notificationService_1.listNotifications)({ limit: 100 }));
    }
    else {
        res.json((0, notificationService_1.listNotifications)({ recipientId: user.id, limit: 100 }));
    }
});
exports.router.get('/export/volume', auth_1.requireAuth, (req, res) => {
    const granularity = req.query.granularity ?? 'day';
    const category = req.query.category;
    const region = req.query.region;
    const csv = (0, exportService_1.exportVolumeCsv)({ granularity, category: category, region });
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="volume-${granularity}.csv"`);
    res.send(csv);
});
exports.router.get('/export/topics', auth_1.requireAuth, (req, res) => {
    const period = req.query.period ?? 'week';
    const category = req.query.category;
    const csv = (0, exportService_1.exportTopicsCsv)({ period, category });
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="topics-${period}.csv"`);
    res.send(csv);
});
exports.router.get('/export/bugs', auth_1.requireAuth, (_req, res) => {
    const csv = (0, exportService_1.exportBugsCsv)();
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="bugs.csv"');
    res.send(csv);
});
exports.router.post('/ingest/email', auth_1.requireAuth, (req, res) => {
    const { customerEmail, customerName, subject, content, region } = req.body ?? {};
    if (!customerEmail || !subject || !content) {
        res.status(400).json({ error: 'customerEmail, subject and content required' });
        return;
    }
    const ticket = (0, mockReceivers_1.ingestEmail)({ customerEmail, customerName, subject, content, region });
    res.status(201).json(ticket);
});
exports.router.post('/ingest/call', auth_1.requireAuth, (req, res) => {
    const { customerEmail, customerName, subject, transcript, region } = req.body ?? {};
    if (!customerEmail || !subject || !transcript) {
        res.status(400).json({ error: 'customerEmail, subject and transcript required' });
        return;
    }
    const ticket = (0, mockReceivers_1.ingestCall)({ customerEmail, customerName, subject, transcript, region });
    res.status(201).json(ticket);
});
exports.router.post('/simulate/ticket', auth_1.requireAuth, (_req, res) => {
    const ticket = (0, mockReceivers_1.generateRandomTicket)();
    res.status(201).json(ticket);
});
exports.router.post('/simulate/burst', auth_1.requireAuth, (req, res) => {
    const count = Math.min(Number(req.body?.count ?? 5), 25);
    const tickets = [];
    for (let i = 0; i < count; i++)
        tickets.push((0, mockReceivers_1.generateRandomTicket)());
    res.status(201).json({ created: tickets.length, tickets });
});
exports.router.post('/simulate/scan-stale', auth_1.requireAuth, (_req, res) => {
    res.json((0, staleScanner_1.scanForStaleness)());
});
//# sourceMappingURL=routes.js.map