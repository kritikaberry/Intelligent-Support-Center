import { useEffect, useState } from 'react';
import { api, downloadCsv } from '../api/client';
import { QuestionTopic, TicketCategory } from '../types';

const CATEGORIES: TicketCategory[] = [
  'Bug',
  'Feature Request',
  'Question',
  'Technical Issue',
  'Billing',
  'Other',
];

export function TopicsPanel({ token }: { token: string }) {
  const [period, setPeriod] = useState<'week' | 'month'>('week');
  const [category, setCategory] = useState('');
  const [topics, setTopics] = useState<QuestionTopic[]>([]);

  useEffect(() => {
    let cancelled = false;
    api
      .topics(token, { period, category })
      .then(t => !cancelled && setTopics(t))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [token, period, category]);

  return (
    <div className="card">
      <h3>Top question topics</h3>
      <div className="controls-row">
        <label>
          Period
          <select value={period} onChange={e => setPeriod(e.target.value as 'week' | 'month')}>
            <option value="week">Week</option>
            <option value="month">Month</option>
          </select>
        </label>
        <label>
          Category
          <select value={category} onChange={e => setCategory(e.target.value)}>
            <option value="">All</option>
            {CATEGORIES.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
        <button
          className="btn ghost"
          onClick={() => downloadCsv('topics', token, { period, category })}
        >
          Export CSV
        </button>
      </div>
      <div className="scroll-y">
        <table>
          <thead>
            <tr>
              <th>Topic</th>
              <th>Category</th>
              <th style={{ textAlign: 'right' }}>Recent</th>
              <th style={{ textAlign: 'right' }}>All time</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {topics.length === 0 && (
              <tr><td colSpan={5} className="empty">No topics yet</td></tr>
            )}
            {topics.map(t => (
              <tr key={t.topic}>
                <td>{t.topic}</td>
                <td>{t.category}</td>
                <td style={{ textAlign: 'right' }}>{t.recentCount}</td>
                <td style={{ textAlign: 'right' }}>{t.frequency}</td>
                <td>{t.isTrending && <span className="badge trending">trending</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
