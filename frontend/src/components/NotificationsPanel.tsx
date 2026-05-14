import { NotificationRecord } from '../types';

const TYPE_LABEL: Record<NotificationRecord['type'], string> = {
  ticket_assigned: 'Assignment',
  ticket_stale: 'Stale',
  customer_reply: 'Customer reply',
  priority_escalated: 'Escalation',
};

export function NotificationsPanel({ notifications }: { notifications: NotificationRecord[] }) {
  return (
    <div className="card">
      <h3>Notifications <span className="badge">{notifications.length}</span></h3>
      <div className="scroll-y">
        <table>
          <thead>
            <tr>
              <th>Type</th>
              <th>Message</th>
              <th>Channels</th>
              <th>Status</th>
              <th>At</th>
            </tr>
          </thead>
          <tbody>
            {notifications.length === 0 && (
              <tr><td colSpan={5} className="empty">No notifications yet</td></tr>
            )}
            {notifications.map(n => (
              <tr key={n.id}>
                <td>{TYPE_LABEL[n.type] ?? n.type}</td>
                <td title={n.message} style={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{n.message}</td>
                <td>{n.channels.join(' · ')}</td>
                <td>
                  <span
                    className={`badge ${n.status === 'sent' ? 'good' : n.status === 'dead_letter' ? 'bad' : 'neutral'}`}
                  >
                    {n.status}
                  </span>
                </td>
                <td className="muted">{new Date(n.createdAt).toLocaleTimeString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
