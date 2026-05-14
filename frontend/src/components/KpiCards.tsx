import { RealTimeMetrics } from '../types';

function formatMs(ms: number): string {
  if (!ms || ms <= 0) return '—';
  const totalMins = Math.round(ms / 60000);
  if (totalMins < 60) return `${totalMins}m`;
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h < 24) return `${h}h ${m}m`;
  const d = Math.floor(h / 24);
  return `${d}d ${h % 24}h`;
}

export function KpiCards({ metrics }: { metrics: RealTimeMetrics }) {
  const slaTone = (pct: number) => (pct >= 95 ? 'good' : pct >= 80 ? 'warn' : 'bad');
  return (
    <div className="kpi-grid">
      <div className="kpi-card">
        <div className="label">Active tickets</div>
        <div className="value">{metrics.activeTickets}</div>
        <div className="sub">currently in queue</div>
      </div>
      <div className={`kpi-card ${metrics.staleTickets > 0 ? 'bad' : 'good'}`}>
        <div className="label">Stale tickets</div>
        <div className="value">{metrics.staleTickets}</div>
        <div className="sub">need attention</div>
      </div>
      <div className="kpi-card">
        <div className="label">Pending reply</div>
        <div className="value">{metrics.pendingReply}</div>
        <div className="sub">waiting for customer</div>
      </div>
      <div className="kpi-card">
        <div className="label">Today total / closed</div>
        <div className="value">
          {metrics.totalToday} <span className="muted" style={{ fontSize: 16 }}>/ {metrics.closedToday}</span>
        </div>
        <div className="sub">created vs resolved</div>
      </div>
      <div className={`kpi-card ${slaTone(metrics.slaComplianceToday)}`}>
        <div className="label">SLA today</div>
        <div className="value">{metrics.slaComplianceToday}%</div>
        <div className="sub">week {metrics.slaComplianceWeek}% · month {metrics.slaComplianceMonth}%</div>
      </div>
      <div className="kpi-card">
        <div className="label">Avg response</div>
        <div className="value">{formatMs(metrics.avgResponseTime)}</div>
        <div className="sub">created → first response</div>
      </div>
      <div className="kpi-card">
        <div className="label">Avg resolution</div>
        <div className="value">{formatMs(metrics.avgResolutionTime)}</div>
        <div className="sub">created → closed</div>
      </div>
    </div>
  );
}
