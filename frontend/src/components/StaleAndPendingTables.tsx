import { PendingReplyRow, StaleTicketRow } from '../types';

export function StaleTable({ rows }: { rows: StaleTicketRow[] }) {
  return (
    <div className="card">
      <h3>Stale tickets <span className="badge">{rows.length}</span></h3>
      <div className="scroll-y">
        <table>
          <thead>
            <tr>
              <th>Subject</th>
              <th>Priority</th>
              <th>Region</th>
              <th>Assignee</th>
              <th style={{ textAlign: 'right' }}>Hours</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="empty">No stale tickets</td>
              </tr>
            )}
            {rows.map(r => (
              <tr key={r.id}>
                <td title={r.subject} style={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.subject}</td>
                <td><span className={`priority-pill ${r.priority}`}>{r.priority}</span></td>
                <td>{r.region}</td>
                <td>{r.assignee ?? <span className="muted">unassigned</span>}</td>
                <td style={{ textAlign: 'right' }}>{r.elapsedHours}h</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PendingTable({ rows }: { rows: PendingReplyRow[] }) {
  return (
    <div className="card">
      <h3>Pending customer reply <span className="badge">{rows.length}</span></h3>
      <div className="scroll-y">
        <table>
          <thead>
            <tr>
              <th>Subject</th>
              <th>Priority</th>
              <th>Assignee</th>
              <th style={{ textAlign: 'right' }}>Since reply</th>
              <th>Flag</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="empty">Nothing pending</td>
              </tr>
            )}
            {rows.map(r => (
              <tr key={r.id}>
                <td title={r.subject} style={{ maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.subject}</td>
                <td><span className={`priority-pill ${r.priority}`}>{r.priority}</span></td>
                <td>{r.assignee ?? <span className="muted">unassigned</span>}</td>
                <td style={{ textAlign: 'right' }}>{r.hoursSinceResponse}h</td>
                <td>
                  {r.needsFollowUp ? <span className="badge critical">follow-up</span> : <span className="badge neutral">ok</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
