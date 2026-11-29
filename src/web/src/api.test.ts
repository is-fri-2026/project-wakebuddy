import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError, setToken, setUnauthorizedHandler } from './api';
import { describeDays } from './format';

function mockFetch(status: number, body: unknown) {
  const fn = vi.fn().mockResolvedValue(new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));
  vi.stubGlobal('fetch', fn);
  return fn;
}

describe('api client', () => {
  beforeEach(() => setToken(null));
  afterEach(() => vi.unstubAllGlobals());

  it('sends the bearer token and JSON body', async () => {
    setToken('abc');
    const fetchMock = mockFetch(200, { items: [], page: 1, pageSize: 5, total: 0 });
    await api.listAlarms(1, 5);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain('/api/alarms?page=1&pageSize=5');
    expect((init as RequestInit).headers).toMatchObject({ Authorization: 'Bearer abc' });
  });

  it('turns an error response into an ApiError with the server message', async () => {
    mockFetch(422, {
      title: 'Unprocessable Entity', status: 422, detail: 'Validation failed',
      errors: [{ field: 'alarmTime', messages: ['alarmTime must be HH:MM'] }, { field: 'weekdays', messages: ['weekdays must not be empty'] }],
    });
    await expect(api.createAlarm({ alarmTime: 'x', weekdays: [], missionIds: [], enabled: true, escalationMinutes: 10 })).rejects.toMatchObject({
      status: 422,
      message: 'alarmTime must be HH:MM. weekdays must not be empty',
    });
  });

  it('logs out on a 401 when a token was sent, but not for a failed login', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    mockFetch(401, { title: 'Unauthorized', status: 401, detail: 'Invalid email or password' });
    await expect(api.login('a@b.c', 'x')).rejects.toMatchObject({ status: 401, message: 'Invalid email or password' });
    expect(handler).not.toHaveBeenCalled();

    setToken('expired');
    await expect(api.listMissions()).rejects.toBeInstanceOf(ApiError);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('reports a network failure as status 0', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fail')));
    await expect(api.listMissions()).rejects.toMatchObject({ status: 0 });
  });

  it('handles 204 No Content', async () => {
    mockFetch(204, null);
    await expect(api.deleteAlarm('id')).resolves.toBeUndefined();
  });
});

describe('describeDays', () => {
  it('names common patterns', () => {
    expect(describeDays([1, 2, 3, 4, 5])).toBe('Weekdays');
    expect(describeDays([6, 7])).toBe('Weekends');
    expect(describeDays([1, 2, 3, 4, 5, 6, 7])).toBe('Every day');
    expect(describeDays([3, 1])).toBe('Mon, Wed');
  });
});
