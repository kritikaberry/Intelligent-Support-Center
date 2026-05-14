import { useCallback, useEffect, useState } from 'react';
import { api, AuthState, clearAuth } from '../api/client';
import { useWebSocket } from '../hooks/useWebSocket';
import { KpiCards } from '../components/KpiCards';
import { DistributionPanels } from '../components/DistributionPanels';
import { StaleTable, PendingTable } from '../components/StaleAndPendingTables';
import { VolumeTrendChart } from '../components/VolumeTrendChart';
import { LaunchPanel } from '../components/LaunchPanel';
import { TopicsPanel } from '../components/TopicsPanel';
import { BugsPanel } from '../components/BugsPanel';
import { RecentTickets } from '../components/RecentTickets';
import { NotificationsPanel } from '../components/NotificationsPanel';
import { IngestForm } from '../components/IngestForm';
import { Toast, ToastStack } from '../components/ToastStack';
import {
  FeatureLaunch,
  NotificationRecord,
  PendingReplyRow,
  RealTimeMetrics,
  StaleTicketRow,
  Ticket,
} from '../types';

interface Props {
  auth: AuthState;
  onLogout: () => void;
}

const TOAST_TYPE_LABEL: Record<NotificationRecord['type'], string> = {
  ticket_assigned: 'Assignment',
  ticket_stale: 'Stale ticket',
  customer_reply: 'Customer reply',
  priority_escalated: 'Escalation',
};

export function DashboardPage({ auth, onLogout }: Props) {
  const [metrics, setMetrics] = useState<RealTimeMetrics | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [stale, setStale] = useState<StaleTicketRow[]>([]);
  const [pending, setPending] = useState<PendingReplyRow[]>([]);
  const [launches, setLaunches] = useState<FeatureLaunch[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [simulating, setSimulating] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const [m, t, s, p, l, n] = await Promise.all([
        api.metrics(auth.token),
        api.tickets(auth.token, { limit: '40' }),
        api.stale(auth.token),
        api.pending(auth.token),
        api.launches(auth.token),
        api.notifications(auth.token),
      ]);
      setMetrics(m);
      setTickets(t);
      setStale(s);
      setPending(p);
      setLaunches(l);
      setNotifications(n);
    } catch (err) {
      if (err instanceof Error && err.message.includes('401')) {
        clearAuth();
        onLogout();
      }
    }
  }, [auth.token, onLogout]);

  useEffect(() => {
    void refresh();
    const id = window.setInterval(refresh, 30_000);
    return () => window.clearInterval(id);
  }, [refresh]);

  useWebSocket(useCallback(msg => {
    if (msg.type === 'metrics') {
      setMetrics(msg.data as RealTimeMetrics);
    } else if (msg.type === 'ticket_created' || msg.type === 'ticket_updated') {
      void refresh();
    } else if (msg.type === 'notification') {
      const n = msg.data as NotificationRecord;
      setNotifications(prev => [n, ...prev].slice(0, 100));
      setToasts(prev => [
        {
          id: n.id,
          title: TOAST_TYPE_LABEL[n.type] ?? n.type,
          body: n.message,
          urgent: n.priority === 'urgent',
        },
        ...prev,
      ].slice(0, 6));
    }
  }, [refresh]));

  async function simulateOne() {
    setSimulating(true);
    try {
      await api.simulateTicket(auth.token);
      await refresh();
    } finally {
      setSimulating(false);
    }
  }

  async function simulateBurst() {
    setSimulating(true);
    try {
      await api.simulateBurst(auth.token, 8);
      await refresh();
    } finally {
      setSimulating(false);
    }
  }

  async function respond(id: string) {
    await api.respond(auth.token, id);
    await refresh();
  }
  async function closeTicket(id: string) {
    await api.close(auth.token, id);
    await refresh();
  }
  async function customerReply(id: string) {
    await api.customerReply(auth.token, id);
    await refresh();
  }

  function logout() {
    clearAuth();
    onLogout();
  }

  return (
    <div className="app-shell">
      <div className="topbar">
        <div className="brand">
          <span className="brand-dot" />
          Intelligent Support Center
        </div>
        <div className="user">
          <button className="btn ghost" onClick={simulateOne} disabled={simulating}>
            Simulate ticket
          </button>
          <button className="btn ghost" onClick={simulateBurst} disabled={simulating}>
            Simulate burst (8)
          </button>
          <IngestForm token={auth.token} onIngested={refresh} />
          <span>{auth.user.name}</span>
          <span className="role-pill">
            {auth.user.role === 'support_manager' ? 'Manager' : 'Agent'}
          </span>
          <button className="btn ghost" onClick={logout}>Sign out</button>
        </div>
      </div>

      <main className="main">
        <div className="section-header">
          <h2>Real-time KPIs</h2>
          {metrics && (
            <div className="muted">
              Updated {new Date(metrics.updatedAt).toLocaleTimeString()} · live via WebSocket
            </div>
          )}
        </div>
        {metrics ? <KpiCards metrics={metrics} /> : <div className="empty">Loading metrics…</div>}

        <div className="section-header"><h2>Distribution</h2></div>
        {metrics && <DistributionPanels metrics={metrics} />}

        <div className="section-header"><h2>Operations</h2></div>
        <div className="grid cols-2">
          <StaleTable rows={stale} />
          <PendingTable rows={pending} />
        </div>

        <div className="section-header"><h2>Trends & launches</h2></div>
        <div className="grid cols-2">
          <VolumeTrendChart token={auth.token} launches={launches} />
          <LaunchPanel
            token={auth.token}
            launches={launches}
            onCreate={launch => setLaunches(prev => [...prev, launch])}
          />
        </div>

        <div className="section-header"><h2>Insights</h2></div>
        <div className="grid cols-2">
          <TopicsPanel token={auth.token} />
          <BugsPanel token={auth.token} />
        </div>

        <div className="section-header"><h2>Activity</h2></div>
        <div className="grid cols-2">
          <RecentTickets
            tickets={tickets}
            onRespond={respond}
            onClose={closeTicket}
            onCustomerReply={customerReply}
          />
          <NotificationsPanel notifications={notifications} />
        </div>
      </main>

      <ToastStack
        toasts={toasts}
        onDismiss={id => setToasts(prev => prev.filter(t => t.id !== id))}
      />
    </div>
  );
}
