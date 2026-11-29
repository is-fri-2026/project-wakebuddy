import type { Alarm, AlarmInput, AlarmPage, AuthResult, BuddyLink, Mission, MissionType, User } from './types';

const BASE: string = import.meta.env.VITE_API_URL ?? 'http://localhost:8080';
const TOKEN_KEY = 'wakebuddy.token';

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// The token lives in sessionStorage: it disappears when the tab closes. Storage can be blocked, so every access is guarded.
export function getToken(): string | null {
  try { return sessionStorage.getItem(TOKEN_KEY); } catch { return null; }
}
export function setToken(token: string | null): void {
  try { token ? sessionStorage.setItem(TOKEN_KEY, token) : sessionStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
}

let onUnauthorized: () => void = () => {};
export function setUnauthorizedHandler(fn: () => void): void { onUnauthorized = fn; }

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.');
  }

  if (res.status === 204) return undefined as T;
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    // Errors are Problem Details (application/problem+json). A 422 also lists what is wrong with each field.
    const problem = data as { detail?: string; errors?: { messages: string[] }[] } | null;
    const fieldMessages = problem?.errors?.flatMap((e) => e.messages) ?? [];
    const text = fieldMessages.length > 0 ? fieldMessages.join('. ') : problem?.detail ?? `Request failed (${res.status})`;
    // A 401 on a call that carried a token means the session ended; the login endpoint's own 401 is a wrong password.
    if (res.status === 401 && token) onUnauthorized();
    throw new ApiError(res.status, text);
  }
  return data as T;
}

export const api = {
  register: (email: string, password: string, displayName: string) => request<AuthResult>('POST', '/api/auth/register', { email, password, displayName }),
  login: (email: string, password: string) => request<AuthResult>('POST', '/api/auth/login', { email, password }),
  me: () => request<User>('GET', '/api/auth/me'),

  listMissions: () => request<Mission[]>('GET', '/api/missions'),
  createMission: (type: MissionType, title: string, config: Record<string, unknown>) => request<Mission>('POST', '/api/missions', { type, title, config }),
  updateMission: (id: string, patch: Partial<Pick<Mission, 'title' | 'active' | 'config'>>) => request<Mission>('PATCH', `/api/missions/${id}`, patch),
  deleteMission: (id: string) => request<void>('DELETE', `/api/missions/${id}`),

  listAlarms: (page: number, pageSize: number) => request<AlarmPage>('GET', `/api/alarms?page=${page}&pageSize=${pageSize}`),
  createAlarm: (input: AlarmInput) => request<Alarm>('POST', '/api/alarms', input),
  updateAlarm: (id: string, input: Partial<AlarmInput>) => request<Alarm>('PATCH', `/api/alarms/${id}`, input),
  deleteAlarm: (id: string) => request<void>('DELETE', `/api/alarms/${id}`),

  listBuddies: () => request<BuddyLink[]>('GET', '/api/buddies'),
  invite: (email: string) => request<BuddyLink>('POST', '/api/buddies', { email }),
  accept: (id: string) => request<BuddyLink>('POST', `/api/buddies/${id}/accept`),
  removeBuddy: (id: string) => request<void>('DELETE', `/api/buddies/${id}`),
};
