import { useEffect, useState } from 'react';
import { api, downloadCsv } from '../api/client';
import { BugReport, FrictionResponse } from '../types';

export function BugsPanel({ token }: { token: string }) {
  const [bugs, setBugs] = useState<BugReport[]>([]);
  const [friction, setFriction] = useState<FrictionResponse | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.bugs(token), api.friction(token)])
      .then(([b, f]) => {
        if (cancelled) return;
        setBugs(b);
        setFriction(f);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div className="card">
      <h3>
        Bugs & friction points
        <button className="btn ghost" onClick={() => downloadCsv('bugs', token)}>Export CSV</button>
      </h3>

      <div className="bug-grid scroll-y">
        {bugs.length === 0 && <div className="empty">No bugs reported yet</div>}
        {bugs.map(b => (
          <div key={b.key} className="bug-row">
            <div>
              <div style={{ fontWeight: 600 }}>{b.bugDescription}</div>
              <div className="muted" style={{ fontSize: 12 }}>
                Affecting: {b.affectedFeature} · sentiment {b.avgSentiment.toFixed(2)}
              </div>
            </div>
            <div className="badge">×{b.frequency}</div>
            <div>{b.isCritical && <span className="badge critical">critical</span>}</div>
          </div>
        ))}
      </div>

      <h3 style={{ marginTop: 16 }}>Friction score by feature</h3>
      <div className="distribution-bar">
        {(friction?.scores ?? []).length === 0 && <div className="empty">Not enough data</div>}
        {(friction?.scores ?? []).map(f => (
          <div key={f.feature} className="row">
            <div>{f.feature}</div>
            <div className="bar">
              <div
                style={{
                  width: `${Math.min(100, f.score * 25)}%`,
                  background: f.score > 1.5 ? 'var(--bad)' : f.score > 0.5 ? 'var(--warn)' : 'var(--accent)',
                }}
              />
            </div>
            <div style={{ textAlign: 'right' }}>{f.score}</div>
          </div>
        ))}
      </div>

      <h3 style={{ marginTop: 16 }}>Negative sentiment by category</h3>
      <div className="distribution-bar">
        {Object.keys(friction?.negativeByCategory ?? {}).length === 0 && (
          <div className="empty">No negative tickets</div>
        )}
        {Object.entries(friction?.negativeByCategory ?? {})
          .sort((a, b) => b[1] - a[1])
          .map(([cat, n]) => (
            <div key={cat} className="row">
              <div>{cat}</div>
              <div className="bar">
                <div style={{ width: `${Math.min(100, n * 8)}%`, background: 'var(--bad)' }} />
              </div>
              <div style={{ textAlign: 'right' }}>{n}</div>
            </div>
          ))}
      </div>
    </div>
  );
}
