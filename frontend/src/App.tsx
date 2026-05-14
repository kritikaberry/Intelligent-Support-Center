import { useState } from 'react';
import { AuthState, loadAuth } from './api/client';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';

export function App() {
  const [auth, setAuth] = useState<AuthState | null>(() => loadAuth());

  if (!auth) {
    return <LoginPage onLogin={setAuth} />;
  }
  return <DashboardPage auth={auth} onLogout={() => setAuth(null)} />;
}
