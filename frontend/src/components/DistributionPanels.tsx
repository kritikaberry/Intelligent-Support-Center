import { RealTimeMetrics } from '../types';

function DistributionBar({ data, palette }: { data: Record<string, number>; palette?: Record<string, string> }) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...entries.map(([, v]) => v));
  return (
    <div className="distribution-bar">
      {entries.length === 0 && <div className="empty">No data</div>}
      {entries.map(([label, value]) => (
        <div key={label} className="row">
          <div title={label} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {label}
          </div>
          <div className="bar">
            <div
              style={{
                width: `${(value / max) * 100}%`,
                background: palette?.[label] ?? 'var(--accent)',
              }}
            />
          </div>
          <div style={{ textAlign: 'right' }}>{value}</div>
        </div>
      ))}
    </div>
  );
}

export function DistributionPanels({ metrics }: { metrics: RealTimeMetrics }) {
  const priorityPalette = {
    P1: 'var(--p1)',
    P2: 'var(--p2)',
    P3: 'var(--p3)',
    P4: 'var(--p4)',
  };
  return (
    <div className="grid cols-3">
      <div className="card">
        <h3>By Priority</h3>
        <DistributionBar data={metrics.ticketsByPriority} palette={priorityPalette} />
      </div>
      <div className="card">
        <h3>By Category</h3>
        <DistributionBar data={metrics.ticketsByCategory} />
      </div>
      <div className="card">
        <h3>By Region</h3>
        <DistributionBar data={metrics.ticketsByRegion} />
      </div>
    </div>
  );
}
