import {
  AuthUser,
  BugReport,
  FeatureLaunch,
  FeatureLaunchImpact,
  FrictionResponse,
  NotificationRecord,
  PendingReplyRow,
  QuestionTopic,
  RealTimeMetrics,
  StaleTicketRow,
  TeamMember,
  Ticket,
  TrendPoint,
} from '../types';

const STORAGE_KEY = 'isc-auth';

export interface AuthState {
  user: AuthUser;
  token: string;
}

export function loadAuth(): AuthState | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthState;
  } catch {
    return null;
  }
}

export function saveAuth(state: AuthState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function clearAuth(): void {
  localStorage.removeItem(STORAGE_KEY);
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  token?: string
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`/api${path}`, { ...init, headers });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status}: ${text}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  login(username: string, password: string): Promise<AuthState> {
    return request<AuthState>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  },
  me(token: string): Promise<{ user: AuthUser }> {
    return request<{ user: AuthUser }>('/auth/me', {}, token);
  },
  metrics(token: string): Promise<RealTimeMetrics> {
    return request<RealTimeMetrics>('/metrics/realtime', {}, token);
  },
  tickets(token: string, params: Record<string, string> = {}): Promise<Ticket[]> {
    const qs = new URLSearchParams(params).toString();
    return request<Ticket[]>(`/tickets${qs ? `?${qs}` : ''}`, {}, token);
  },
  stale(token: string): Promise<StaleTicketRow[]> {
    return request<StaleTicketRow[]>('/stale-tickets', {}, token);
  },
  pending(token: string): Promise<PendingReplyRow[]> {
    return request<PendingReplyRow[]>('/pending-reply', {}, token);
  },
  trends(
    token: string,
    params: { granularity?: 'day' | 'week'; category?: string; region?: string; rangeDays?: number } = {}
  ): Promise<TrendPoint[]> {
    const qs = new URLSearchParams(
      Object.entries(params).reduce<Record<string, string>>((acc, [k, v]) => {
        if (v !== undefined && v !== '') acc[k] = String(v);
        return acc;
      }, {})
    ).toString();
    return request<TrendPoint[]>(`/trends/volume${qs ? `?${qs}` : ''}`, {}, token);
  },
  launches(token: string): Promise<FeatureLaunch[]> {
    return request<FeatureLaunch[]>('/launches', {}, token);
  },
  createLaunch(
    token: string,
    body: { name: string; launchDate: string; description?: string; affectedFeatures?: string[] }
  ): Promise<FeatureLaunch> {
    return request<FeatureLaunch>('/launches', {
      method: 'POST',
      body: JSON.stringify(body),
    }, token);
  },
  launchImpact(token: string, id: string): Promise<FeatureLaunchImpact> {
    return request<FeatureLaunchImpact>(`/launches/${id}/impact`, {}, token);
  },
  topics(token: string, params: { period?: 'week' | 'month'; category?: string } = {}): Promise<QuestionTopic[]> {
    const qs = new URLSearchParams(
      Object.entries(params).reduce<Record<string, string>>((acc, [k, v]) => {
        if (v !== undefined && v !== '') acc[k] = String(v);
        return acc;
      }, {})
    ).toString();
    return request<QuestionTopic[]>(`/topics${qs ? `?${qs}` : ''}`, {}, token);
  },
  bugs(token: string): Promise<BugReport[]> {
    return request<BugReport[]>('/bugs', {}, token);
  },
  friction(token: string): Promise<FrictionResponse> {
    return request<FrictionResponse>('/friction', {}, token);
  },
  notifications(token: string): Promise<NotificationRecord[]> {
    return request<NotificationRecord[]>('/notifications', {}, token);
  },
  team(token: string): Promise<TeamMember[]> {
    return request<TeamMember[]>('/team', {}, token);
  },
  ingestEmail(
    token: string,
    body: { customerEmail: string; customerName?: string; subject: string; content: string; region?: string }
  ): Promise<Ticket> {
    return request<Ticket>('/ingest/email', {
      method: 'POST',
      body: JSON.stringify(body),
    }, token);
  },
  simulateTicket(token: string): Promise<Ticket> {
    return request<Ticket>('/simulate/ticket', { method: 'POST' }, token);
  },
  simulateBurst(token: string, count: number): Promise<{ created: number; tickets: Ticket[] }> {
    return request<{ created: number; tickets: Ticket[] }>('/simulate/burst', {
      method: 'POST',
      body: JSON.stringify({ count }),
    }, token);
  },
  respond(token: string, id: string): Promise<Ticket> {
    return request<Ticket>(`/tickets/${id}/respond`, { method: 'POST' }, token);
  },
  customerReply(token: string, id: string): Promise<Ticket> {
    return request<Ticket>(`/tickets/${id}/customer-reply`, { method: 'POST' }, token);
  },
  close(token: string, id: string): Promise<Ticket> {
    return request<Ticket>(`/tickets/${id}/close`, { method: 'POST' }, token);
  },
  exportUrl(kind: 'volume' | 'topics' | 'bugs', token: string, params: Record<string, string> = {}): string {
    const qs = new URLSearchParams({ ...params }).toString();
    // Note: bearer tokens can't be used with anchor download. We embed token as query for demo only.
    return `/api/export/${kind}${qs ? `?${qs}` : ''}#${encodeURIComponent(token)}`;
  },
};

/**
 * Download a CSV file with auth headers using fetch + blob.
 */
export async function downloadCsv(kind: 'volume' | 'topics' | 'bugs', token: string, params: Record<string, string> = {}): Promise<void> {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`/api/export/${kind}${qs ? `?${qs}` : ''}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Export failed: ${res.status}`);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${kind}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
