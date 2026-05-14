import { Router } from 'express';
import { store } from '../stores';
import { DEMO_USERS, makeToken, requireAuth } from './auth';
import {
  getPendingReplyTickets,
  getRealTimeMetrics,
  getStaleTickets,
} from '../services/metricsService';
import { getVolumeTrend } from '../services/trendService';
import {
  createFeatureLaunch,
  getLaunchImpact,
  listFeatureLaunches,
} from '../services/launchService';
import { getTopTopics } from '../services/topicService';
import {
  getFrictionScores,
  getNegativeSentimentByCategory,
  getTopBugs,
} from '../services/bugService';
import {
  exportBugsCsv,
  exportTopicsCsv,
  exportVolumeCsv,
} from '../services/exportService';
import { listNotifications } from '../services/notificationService';
import {
  generateRandomTicket,
  ingestCall,
  ingestEmail,
} from '../services/mockReceivers';
import {
  recordCustomerReply,
  recordSupportResponse,
  transitionStatus,
} from '../services/ticketService';
import { scanForStaleness } from '../services/staleScanner';

export const router = Router();

router.post('/auth/login', (req, res) => {
  const { username, password } = req.body ?? {};
  if (!username || !password) {
    res.status(400).json({ error: 'username and password required' });
    return;
  }
  const user = DEMO_USERS[username as keyof typeof DEMO_USERS];
  if (!user || password !== 'demo') {
    res.status(401).json({ error: 'invalid credentials. Try manager/demo or agent/demo.' });
    return;
  }
  res.json({ user, token: makeToken(user) });
});

router.get('/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

router.get('/metrics/realtime', requireAuth, (_req, res) => {
  res.json(getRealTimeMetrics());
});

router.get('/tickets', requireAuth, (req, res) => {
  const status = req.query.status as string | undefined;
  const category = req.query.category as string | undefined;
  const region = req.query.region as string | undefined;
  const limit = Number(req.query.limit ?? 200);
  let tickets = store.getTickets();
  if (status) tickets = tickets.filter(t => t.status === status);
  if (category) tickets = tickets.filter(t => t.category === category);
  if (region) tickets = tickets.filter(t => t.region === region);
  tickets = tickets
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, limit);
  res.json(tickets);
});

router.get('/tickets/:id', requireAuth, (req, res) => {
  const ticket = store.tickets.get(req.params.id);
  if (!ticket) {
    res.status(404).json({ error: 'ticket not found' });
    return;
  }
  const events = store.ticketEvents
    .filter(e => e.ticketId === ticket.id)
    .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  res.json({ ticket, events });
});

router.post('/tickets/:id/respond', requireAuth, (req, res) => {
  const ticket = recordSupportResponse(req.params.id, req.user!.id);
  if (!ticket) {
    res.status(404).json({ error: 'ticket not found' });
    return;
  }
  res.json(ticket);
});

router.post('/tickets/:id/customer-reply', requireAuth, (req, res) => {
  const ticket = recordCustomerReply(req.params.id);
  if (!ticket) {
    res.status(404).json({ error: 'ticket not found' });
    return;
  }
  res.json(ticket);
});

router.post('/tickets/:id/close', requireAuth, (req, res) => {
  const ticket = transitionStatus(
    req.params.id,
    'closed',
    req.user!.id,
    'support_member'
  );
  if (!ticket) {
    res.status(404).json({ error: 'ticket not found' });
    return;
  }
  res.json(ticket);
});

router.get('/stale-tickets', requireAuth, (_req, res) => {
  res.json(getStaleTickets());
});

router.get('/pending-reply', requireAuth, (_req, res) => {
  res.json(getPendingReplyTickets());
});

router.get('/trends/volume', requireAuth, (req, res) => {
  const granularity = (req.query.granularity as 'day' | 'week') ?? 'day';
  const category = req.query.category as string | undefined;
  const region = req.query.region as string | undefined;
  const rangeDays = req.query.rangeDays ? Number(req.query.rangeDays) : undefined;
  res.json(
    getVolumeTrend({
      granularity,
      category: category as never,
      region,
      rangeDays,
    })
  );
});

router.get('/launches', requireAuth, (_req, res) => {
  res.json(listFeatureLaunches());
});

router.post('/launches', requireAuth, (req, res) => {
  const { name, launchDate, description, affectedFeatures } = req.body ?? {};
  if (!name || !launchDate) {
    res.status(400).json({ error: 'name and launchDate required' });
    return;
  }
  const launch = createFeatureLaunch({ name, launchDate, description, affectedFeatures });
  res.status(201).json(launch);
});

router.get('/launches/:id/impact', requireAuth, (req, res) => {
  const impact = getLaunchImpact(req.params.id);
  if (!impact) {
    res.status(404).json({ error: 'launch not found' });
    return;
  }
  res.json(impact);
});

router.get('/topics', requireAuth, (req, res) => {
  const period = (req.query.period as 'week' | 'month') ?? 'week';
  const category = req.query.category as string | undefined;
  const limit = Number(req.query.limit ?? 10);
  res.json(getTopTopics({ limit, period, category }));
});

router.get('/bugs', requireAuth, (req, res) => {
  const limit = Number(req.query.limit ?? 10);
  res.json(getTopBugs(limit));
});

router.get('/friction', requireAuth, (_req, res) => {
  res.json({
    scores: getFrictionScores(),
    negativeByCategory: getNegativeSentimentByCategory(),
  });
});

router.get('/team', requireAuth, (_req, res) => {
  res.json(store.getTeamMembers());
});

router.get('/notifications', requireAuth, (req, res) => {
  const user = req.user!;
  // Managers see all, agents only their own
  if (user.role === 'support_manager') {
    res.json(listNotifications({ limit: 100 }));
  } else {
    res.json(listNotifications({ recipientId: user.id, limit: 100 }));
  }
});

router.get('/export/volume', requireAuth, (req, res) => {
  const granularity = (req.query.granularity as 'day' | 'week') ?? 'day';
  const category = req.query.category as string | undefined;
  const region = req.query.region as string | undefined;
  const csv = exportVolumeCsv({ granularity, category: category as never, region });
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="volume-${granularity}.csv"`);
  res.send(csv);
});

router.get('/export/topics', requireAuth, (req, res) => {
  const period = (req.query.period as 'week' | 'month') ?? 'week';
  const category = req.query.category as string | undefined;
  const csv = exportTopicsCsv({ period, category });
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="topics-${period}.csv"`);
  res.send(csv);
});

router.get('/export/bugs', requireAuth, (_req, res) => {
  const csv = exportBugsCsv();
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="bugs.csv"');
  res.send(csv);
});

router.post('/ingest/email', requireAuth, (req, res) => {
  const { customerEmail, customerName, subject, content, region } = req.body ?? {};
  if (!customerEmail || !subject || !content) {
    res.status(400).json({ error: 'customerEmail, subject and content required' });
    return;
  }
  const ticket = ingestEmail({ customerEmail, customerName, subject, content, region });
  res.status(201).json(ticket);
});

router.post('/ingest/call', requireAuth, (req, res) => {
  const { customerEmail, customerName, subject, transcript, region } = req.body ?? {};
  if (!customerEmail || !subject || !transcript) {
    res.status(400).json({ error: 'customerEmail, subject and transcript required' });
    return;
  }
  const ticket = ingestCall({ customerEmail, customerName, subject, transcript, region });
  res.status(201).json(ticket);
});

router.post('/simulate/ticket', requireAuth, (_req, res) => {
  const ticket = generateRandomTicket();
  res.status(201).json(ticket);
});

router.post('/simulate/burst', requireAuth, (req, res) => {
  const count = Math.min(Number(req.body?.count ?? 5), 25);
  const tickets = [];
  for (let i = 0; i < count; i++) tickets.push(generateRandomTicket());
  res.status(201).json({ created: tickets.length, tickets });
});

router.post('/simulate/scan-stale', requireAuth, (_req, res) => {
  res.json(scanForStaleness());
});
