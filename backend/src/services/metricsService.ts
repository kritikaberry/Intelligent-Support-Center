import { RealTimeMetrics, Ticket, TicketCategory } from '../types';
import { store } from '../stores';

const DAY = 24 * 60 * 60 * 1000;

function startOf(date: Date, kind: 'day' | 'week' | 'month'): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  if (kind === 'week') {
    const day = d.getDay();
    d.setDate(d.getDate() - day);
  }
  if (kind === 'month') {
    d.setDate(1);
  }
  return d;
}

function compliancePct(tickets: Ticket[]): number {
  const closed = tickets.filter(t => t.status === 'closed' && t.slaMet !== undefined);
  if (closed.length === 0) return 100;
  const met = closed.filter(t => t.slaMet).length;
  return Math.round((met / closed.length) * 1000) / 10;
}

function average(values: number[]): number {
  if (values.length === 0) return 0;
  const sum = values.reduce((a, b) => a + b, 0);
  return Math.round(sum / values.length);
}

function distribution<T extends keyof Ticket>(
  tickets: Ticket[],
  field: T
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const t of tickets) {
    const k = String(t[field]);
    out[k] = (out[k] ?? 0) + 1;
  }
  return out;
}

export function getRealTimeMetrics(): RealTimeMetrics {
  const cached = store.cacheGet<RealTimeMetrics>('metrics:realtime');
  if (cached) return cached;

  const tickets = store.getTickets();
  const now = new Date();
  const dayStart = startOf(now, 'day');
  const weekStart = startOf(now, 'week');
  const monthStart = startOf(now, 'month');

  const closedToday = tickets.filter(
    t => t.status === 'closed' && t.closedAt && t.closedAt >= dayStart
  );
  const closedWeek = tickets.filter(
    t => t.status === 'closed' && t.closedAt && t.closedAt >= weekStart
  );
  const closedMonth = tickets.filter(
    t => t.status === 'closed' && t.closedAt && t.closedAt >= monthStart
  );

  const createdToday = tickets.filter(t => t.createdAt >= dayStart);
  const allCategories: TicketCategory[] = [
    'Bug',
    'Feature Request',
    'Question',
    'Technical Issue',
    'Billing',
    'Other',
  ];
  const byCategory = distribution(tickets, 'category');
  for (const c of allCategories) if (!(c in byCategory)) byCategory[c] = 0;

  const metrics: RealTimeMetrics = {
    activeTickets: tickets.filter(t => t.status === 'active').length,
    staleTickets: tickets.filter(t => t.status === 'stale' || t.isStale).length,
    pendingReply: tickets.filter(t => t.status === 'pending_reply').length,
    closedToday: closedToday.length,
    totalToday: createdToday.length,
    slaComplianceToday: compliancePct(closedToday),
    slaComplianceWeek: compliancePct(closedWeek),
    slaComplianceMonth: compliancePct(closedMonth),
    avgResponseTime: average(
      tickets.filter(t => t.responseTime).map(t => t.responseTime as number)
    ),
    avgResolutionTime: average(
      tickets.filter(t => t.resolutionTime).map(t => t.resolutionTime as number)
    ),
    ticketsByPriority: distribution(tickets, 'priority'),
    ticketsByCategory: byCategory,
    ticketsByRegion: distribution(tickets, 'region'),
    updatedAt: new Date().toISOString(),
  };

  store.cacheSet('metrics:realtime', metrics, 5_000);
  return metrics;
}

export function getStaleTickets() {
  const now = Date.now();
  return store
    .getTickets()
    .filter(t => t.status === 'stale' || t.isStale)
    .map(t => ({
      id: t.id,
      subject: t.subject,
      assignedTo: t.assignedTo,
      assignee: t.assignedTo ? store.teamMembers.get(t.assignedTo)?.name : null,
      priority: t.priority,
      category: t.category,
      region: t.region,
      createdAt: t.createdAt,
      elapsedHours: Math.round(((now - t.createdAt.getTime()) / (60 * 60 * 1000)) * 10) / 10,
    }))
    .sort((a, b) => b.elapsedHours - a.elapsedHours);
}

export function getPendingReplyTickets() {
  const now = Date.now();
  return store
    .getTickets()
    .filter(t => t.status === 'pending_reply')
    .map(t => ({
      id: t.id,
      subject: t.subject,
      assignedTo: t.assignedTo,
      assignee: t.assignedTo ? store.teamMembers.get(t.assignedTo)?.name : null,
      priority: t.priority,
      category: t.category,
      region: t.region,
      lastResponseAt: t.lastResponseAt,
      hoursSinceResponse: t.lastResponseAt
        ? Math.round(((now - t.lastResponseAt.getTime()) / (60 * 60 * 1000)) * 10) / 10
        : 0,
      needsFollowUp: t.needsFollowUp,
    }))
    .sort((a, b) => b.hoursSinceResponse - a.hoursSinceResponse);
}

export { DAY };
