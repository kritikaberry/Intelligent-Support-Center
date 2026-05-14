import { Ticket } from '../types';

interface Props {
  tickets: Ticket[];
  onRespond: (id: string) => void;
  onClose: (id: string) => void;
  onCustomerReply: (id: string) => void;
}

function statusBadge(t: Ticket): { label: string; cls: string } {
  switch (t.status) {
    case 'active':
      return { label: 'active', cls: 'neutral' };
    case 'pending_reply':
      return { label: 'pending reply', cls: 'good' };
    case 'stale':
      return { label: 'stale', cls: 'critical' };
    case 'closed':
      return { label: t.slaMet ? 'closed (SLA met)' : 'closed (missed SLA)', cls: t.slaMet ? 'good' : 'bad' };
  }
}

function sentimentBadge(t: Ticket) {
  if (t.sentimentCategory === 'Positive') return <span className="badge good">positive</span>;
  if (t.sentimentCategory === 'Negative') return <span className="badge bad">negative</span>;
  return <span className="badge neutral">neutral</span>;
}

export function RecentTickets({ tickets, onRespond, onClose, onCustomerReply }: Props) {
  return (
    <div className="card">
      <h3>Recent tickets <span className="badge">{tickets.length}</span></h3>
      <div className="scroll-y">
        <table>
          <thead>
            <tr>
              <th>Subject</th>
              <th>Customer</th>
              <th>Pri</th>
              <th>Cat</th>
              <th>Region</th>
              <th>Sentiment</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {tickets.length === 0 && (
              <tr><td colSpan={8} className="empty">No tickets</td></tr>
            )}
            {tickets.map(t => {
              const s = statusBadge(t);
              return (
                <tr key={t.id}>
                  <td title={t.subject} style={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {t.subject}
                  </td>
                  <td title={t.customerEmail} style={{ maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {t.customerName ?? t.customerEmail}
                  </td>
                  <td><span className={`priority-pill ${t.priority}`}>{t.priority}</span></td>
                  <td>{t.category}</td>
                  <td>{t.region}</td>
                  <td>{sentimentBadge(t)}</td>
                  <td><span className={`badge ${s.cls}`}>{s.label}</span></td>
                  <td style={{ textAlign: 'right' }}>
                    {t.status !== 'closed' && (
                      <div className="flex gap-8" style={{ justifyContent: 'flex-end' }}>
                        {t.status === 'active' && (
                          <button className="btn ghost" onClick={() => onRespond(t.id)}>Respond</button>
                        )}
                        {t.status === 'pending_reply' && (
                          <button className="btn ghost" onClick={() => onCustomerReply(t.id)}>Reply</button>
                        )}
                        <button className="btn ghost" onClick={() => onClose(t.id)}>Close</button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
