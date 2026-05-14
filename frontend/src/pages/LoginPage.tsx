import { useState } from 'react';
import { api, AuthState, saveAuth } from '../api/client';

interface Props {
  onLogin: (state: AuthState) => void;
}

export function LoginPage({ onLogin }: Props) {
  const [username, setUsername] = useState('manager');
  const [password, setPassword] = useState('demo');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const state = await api.login(username, password);
      saveAuth(state);
      onLogin(state);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={handleSubmit}>
        <div className="flex gap-8" style={{ alignItems: 'center', marginBottom: 8 }}>
          <span className="brand-dot" style={{ width: 12, height: 12, borderRadius: 999, background: 'var(--accent)' }} />
          <h1>Intelligent Support Center</h1>
        </div>
        <p className="subtitle">
          Real-time triage, routing & analytics for customer support
        </p>

        <label htmlFor="username">Username</label>
        <input
          id="username"
          value={username}
          onChange={e => setUsername(e.target.value)}
          required
        />

        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          required
        />

        {error && <div className="error">{error}</div>}

        <div className="actions">
          <button className="btn" type="submit" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </div>

        <div className="demo-hint">
          <strong>Demo accounts</strong> — both with password <code>demo</code>:
          <br />• <code>manager</code> — Support Manager (full view)
          <br />• <code>agent</code> — Support Agent (assigned tickets + notifications)
        </div>
      </form>
    </div>
  );
}
