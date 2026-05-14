import { useState } from 'react';
import { api } from '../api/client';

interface Props {
  token: string;
  onIngested: () => void;
}

export function IngestForm({ token, onIngested }: Props) {
  const [open, setOpen] = useState(false);
  const [customerEmail, setEmail] = useState('alex@acme.com');
  const [customerName, setName] = useState('Alex Wang');
  const [subject, setSubject] = useState('Webhook failing intermittently');
  const [content, setContent] = useState(
    'Our webhook integration has been failing intermittently since this morning. Please help — this is blocking production!'
  );
  const [region, setRegion] = useState('NA');
  const [busy, setBusy] = useState(false);

  if (!open) {
    return (
      <button className="btn ghost" onClick={() => setOpen(true)}>
        Submit incoming email
      </button>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.ingestEmail(token, { customerEmail, customerName, subject, content, region });
      onIngested();
      setOpen(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="card"
      onSubmit={submit}
      style={{ position: 'fixed', top: 80, right: 24, width: 360, zIndex: 50, boxShadow: 'var(--shadow)' }}
    >
      <h3>
        Simulate incoming email
        <button type="button" className="btn ghost" onClick={() => setOpen(false)}>×</button>
      </h3>
      <label className="muted" style={{ fontSize: 12 }}>Customer email</label>
      <input value={customerEmail} onChange={e => setEmail(e.target.value)} required />
      <label className="muted" style={{ fontSize: 12, marginTop: 8, display: 'block' }}>Customer name</label>
      <input value={customerName} onChange={e => setName(e.target.value)} />
      <label className="muted" style={{ fontSize: 12, marginTop: 8, display: 'block' }}>Region</label>
      <select value={region} onChange={e => setRegion(e.target.value)}>
        <option value="NA">NA</option>
        <option value="EMEA">EMEA</option>
        <option value="APAC">APAC</option>
        <option value="LATAM">LATAM</option>
        <option value="Global">Global</option>
      </select>
      <label className="muted" style={{ fontSize: 12, marginTop: 8, display: 'block' }}>Subject</label>
      <input value={subject} onChange={e => setSubject(e.target.value)} required />
      <label className="muted" style={{ fontSize: 12, marginTop: 8, display: 'block' }}>Content</label>
      <textarea
        value={content}
        onChange={e => setContent(e.target.value)}
        rows={5}
        style={{ width: '100%', resize: 'vertical' }}
        required
      />
      <div style={{ marginTop: 12, display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <button className="btn ghost" type="button" onClick={() => setOpen(false)}>Cancel</button>
        <button className="btn" type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit'}</button>
      </div>
    </form>
  );
}
