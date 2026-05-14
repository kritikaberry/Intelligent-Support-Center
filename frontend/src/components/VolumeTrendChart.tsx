import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { downloadCsv, api } from '../api/client';
import { FeatureLaunch, TicketCategory, TrendPoint } from '../types';

const CATEGORIES: TicketCategory[] = [
  'Bug',
  'Feature Request',
  'Question',
  'Technical Issue',
  'Billing',
  'Other',
];

const REGIONS = ['NA', 'EMEA', 'APAC', 'LATAM', 'Global'];

interface Props {
  token: string;
  launches: FeatureLaunch[];
}

export function VolumeTrendChart({ token, launches }: Props) {
  const [granularity, setGranularity] = useState<'day' | 'week'>('day');
  const [category, setCategory] = useState('');
  const [region, setRegion] = useState('');
  const [data, setData] = useState<TrendPoint[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .trends(token, { granularity, category, region })
      .then(d => {
        if (!cancelled) setData(d);
      })
      .catch(() => {})
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [token, granularity, category, region]);

  const chartData = useMemo(
    () =>
      data.map(d => ({
        ts: new Date(d.timestamp).getTime(),
        date: new Date(d.timestamp).toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
        }),
        value: d.value,
        isSpike: d.isSpike,
      })),
    [data]
  );

  const spikes = chartData.filter(p => p.isSpike);

  return (
    <div className="card">
      <h3>
        Ticket volume trend
        <span className="badge">{granularity}</span>
      </h3>
      <div className="controls-row">
        <label>
          Granularity
          <select
            value={granularity}
            onChange={e => setGranularity(e.target.value as 'day' | 'week')}
          >
            <option value="day">Daily (30d)</option>
            <option value="week">Weekly (12w)</option>
          </select>
        </label>
        <label>
          Category
          <select value={category} onChange={e => setCategory(e.target.value)}>
            <option value="">All</option>
            {CATEGORIES.map(c => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label>
          Region
          <select value={region} onChange={e => setRegion(e.target.value)}>
            <option value="">All</option>
            {REGIONS.map(r => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
        <button
          className="btn ghost"
          onClick={() => {
            void downloadCsv('volume', token, { granularity, category, region });
          }}
        >
          Export CSV
        </button>
      </div>

      <div style={{ width: '100%', height: 280 }}>
        {loading && chartData.length === 0 ? (
          <div className="empty">Loading…</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="vol" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4f86ff" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="#4f86ff" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#25305a" strokeDasharray="3 3" />
              <XAxis dataKey="date" stroke="#94a3c4" minTickGap={20} />
              <YAxis allowDecimals={false} stroke="#94a3c4" />
              <Tooltip
                contentStyle={{
                  background: '#131a30',
                  border: '1px solid #25305a',
                  borderRadius: 8,
                }}
                labelStyle={{ color: '#94a3c4' }}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#4f86ff"
                strokeWidth={2}
                fill="url(#vol)"
              />
              {spikes.map(s => (
                <ReferenceDot
                  key={s.ts}
                  x={s.date}
                  y={s.value}
                  r={5}
                  fill="#ff5c7a"
                  stroke="#ff5c7a"
                />
              ))}
              {granularity === 'day' &&
                launches.map(launch => {
                  const dateLabel = new Date(launch.launchDate).toLocaleDateString(
                    undefined,
                    { month: 'short', day: 'numeric' }
                  );
                  return (
                    <ReferenceLine
                      key={launch.id}
                      x={dateLabel}
                      stroke="#f5b94d"
                      strokeDasharray="4 3"
                      label={{
                        value: launch.name,
                        position: 'top',
                        fill: '#f5b94d',
                        fontSize: 11,
                      }}
                    />
                  );
                })}
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
      <div className="muted" style={{ fontSize: 12, marginTop: 8 }}>
        Spikes (red dots) = days exceeding the previous 7-day average by 50%+. Dashed lines mark feature launches.
      </div>
    </div>
  );
}
