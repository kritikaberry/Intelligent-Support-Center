import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { FeatureLaunch, FeatureLaunchImpact } from '../types';

interface Props {
  token: string;
  launches: FeatureLaunch[];
  onCreate: (launch: FeatureLaunch) => void;
}

export function LaunchPanel({ token, launches, onCreate }: Props) {
  const [impacts, setImpacts] = useState<Record<string, FeatureLaunchImpact>>({});
  const [name, setName] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const next: Record<string, FeatureLaunchImpact> = {};
      for (const l of launches) {
        try {
          const impact = await api.launchImpact(token, l.id);
          if (cancelled) return;
          next[l.id] = impact;
        } catch {
          // ignore
        }
      }
      if (!cancelled) setImpacts(next);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [token, launches]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !date) return;
    setSubmitting(true);
    try {
      const launch = await api.createLaunch(token, {
        name: name.trim(),
        launchDate: new Date(date).toISOString(),
        description: description.trim(),
      });
      onCreate(launch);
      setName('');
      setDescription('');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="card">
      <h3>Feature launches</h3>
      <form className="controls-row" onSubmit={submit} style={{ marginBottom: 16 }}>
        <input
          placeholder="Launch name"
          value={name}
          onChange={e => setName(e.target.value)}
          style={{ flex: 1, minWidth: 120 }}
        />
        <input
          type="date"
          value={date}
          onChange={e => setDate(e.target.value)}
        />
        <input
          placeholder="Description (optional)"
          value={description}
          onChange={e => setDescription(e.target.value)}
          style={{ flex: 1, minWidth: 160 }}
        />
        <button className="btn" type="submit" disabled={submitting}>
          {submitting ? 'Adding…' : 'Add launch'}
        </button>
      </form>

      <div className="launch-list">
        {launches.length === 0 && <div className="empty">No launches recorded yet.</div>}
        {launches.map(l => {
          const impact = impacts[l.id];
          const trend = impact && impact.percentageChange > 0 ? 'bad' : impact && impact.percentageChange < 0 ? 'good' : 'neutral';
          return (
            <div key={l.id} className="launch-row">
              <div>
                <div className="name">{l.name}</div>
                <div className="meta">
                  {new Date(l.launchDate).toLocaleDateString()} · {l.description || '—'}
                </div>
                {impact && (
                  <div className="meta" style={{ marginTop: 4 }}>
                    Before: {impact.volumeBefore} · After: {impact.volumeAfter} ·
                    Top categories: {impact.topCategories.map(c => `${c.category}(${c.count})`).join(', ') || '—'}
                  </div>
                )}
              </div>
              <div>
                {impact ? (
                  <span className={`badge ${trend}`}>
                    {impact.percentageChange > 0 ? '+' : ''}
                    {impact.percentageChange}%
                  </span>
                ) : (
                  <span className="badge neutral">loading…</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
