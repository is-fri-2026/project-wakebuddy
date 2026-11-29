import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { DAY_NAMES, describeDays } from '../format';
import type { Alarm, AlarmInput, Mission } from '../types';

const PAGE_SIZE = 5;
const MISSION_ICON: Record<Mission['type'], string> = { math: '🧮', qr: '📷', squat: '🏋️', pushup: '💪' };
const EMPTY: AlarmInput = { alarmTime: '07:00', weekdays: [1, 2, 3, 4, 5], missionIds: [], enabled: true, escalationMinutes: 10 };

export function AlarmsPage() {
  const [alarms, setAlarms] = useState<Alarm[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [editing, setEditing] = useState<{ id: string | null; input: AlarmInput } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (p: number) => {
    setLoading(true);
    try {
      const res = await api.listAlarms(p, PAGE_SIZE);
      // After deleting the last alarm of the last page, step back one page.
      if (res.items.length === 0 && p > 1) return setPage(p - 1);
      setAlarms(res.items);
      setTotal(res.total);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load alarms');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(page); }, [load, page]);
  useEffect(() => { api.listMissions().then(setMissions).catch(() => setMissions([])); }, []);

  const missionTitle = (id: string) => missions.find((m) => m.id === id)?.title ?? 'Mission';
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    try {
      if (editing.id) await api.updateAlarm(editing.id, editing.input);
      else await api.createAlarm(editing.input);
      setEditing(null);
      await load(page);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the alarm');
    }
  }

  async function toggle(a: Alarm) {
    try { await api.updateAlarm(a.id, { enabled: !a.enabled }); await load(page); }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not update the alarm'); }
  }

  async function remove(a: Alarm) {
    if (!window.confirm(`Delete the ${a.alarmTime} alarm?`)) return;
    try { await api.deleteAlarm(a.id); await load(page); }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not delete the alarm'); }
  }

  const set = (patch: Partial<AlarmInput>) => editing && setEditing({ ...editing, input: { ...editing.input, ...patch } });
  const flip = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  return (
    <section>
      <div className="row between">
        <h2>My alarms</h2>
        {!editing && <button onClick={() => setEditing({ id: null, input: { ...EMPTY, missionIds: missions[0] ? [missions[0].id] : [] } })}>New alarm</button>}
      </div>
      {error && <p role="alert" className="error">{error}</p>}

      {editing && (
        <form className="card" onSubmit={save}>
          <h3>{editing.id ? 'Edit alarm' : 'New alarm'}</h3>
          <label>Time
            <input type="time" value={editing.input.alarmTime} onChange={(e) => set({ alarmTime: e.target.value })} required />
          </label>
          <fieldset>
            <legend>Repeat on</legend>
            <div className="chips">
              {DAY_NAMES.map((name, i) => (
                <label key={name} className={editing.input.weekdays.includes(i + 1) ? 'chip on' : 'chip'}>
                  <input type="checkbox" checked={editing.input.weekdays.includes(i + 1)} onChange={() => set({ weekdays: flip(editing.input.weekdays, i + 1) })} />
                  {name}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Missions (pick at least one)</legend>
            <div className="chips">
            {missions.map((m) => (
              <label key={m.id} className={editing.input.missionIds.includes(m.id) ? 'chip on' : 'chip'}>
                <input type="checkbox" checked={editing.input.missionIds.includes(m.id)} onChange={() => set({ missionIds: flip(editing.input.missionIds, m.id) })} />
                {MISSION_ICON[m.type]} {m.title}
              </label>
            ))}
            </div>
          </fieldset>
          <label>Tell my buddy after (minutes)
            <input type="number" min={1} max={120} value={editing.input.escalationMinutes} onChange={(e) => set({ escalationMinutes: Number(e.target.value) })} required />
          </label>
          <div className="row">
            <button type="submit" disabled={editing.input.weekdays.length === 0 || editing.input.missionIds.length === 0}>Save</button>
            <button type="button" className="secondary" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}

      {loading && alarms.length === 0 ? <p className="muted">Loading…</p> : alarms.length === 0 ? (
        <div className="empty card">
          <div className="empty-icon" aria-hidden="true">⏰</div>
          <p><strong>No alarms yet</strong></p>
          <p className="muted">Create one, pick a mission, and WakeBuddy makes sure you get up.</p>
        </div>
      ) : (
        <ul className="list">
          {alarms.map((a) => (
            <li key={a.id} className={a.enabled ? 'card alarm' : 'card alarm off'}>
              <div className="alarm-main">
                <div className="alarm-top">
                  <strong className="time">{a.alarmTime}</strong>
                  <button
                    role="switch"
                    aria-checked={a.enabled}
                    aria-label={`${a.alarmTime} alarm`}
                    className="switch"
                    onClick={() => toggle(a)}
                  />
                </div>
                <div className="days">{describeDays(a.weekdays)}</div>
                <div className="chips">
                  {a.missionIds.map((id) => {
                    const m = missions.find((x) => x.id === id);
                    return <span key={id} className="chip static">{m ? MISSION_ICON[m.type] : '•'} {missionTitle(id)}</span>;
                  })}
                </div>
                <div className="muted small">👥 Buddy is told after {a.escalationMinutes} min</div>
              </div>
              <div className="row actions">
                <button className="secondary" onClick={() => setEditing({ id: a.id, input: { alarmTime: a.alarmTime, weekdays: a.weekdays, missionIds: a.missionIds, enabled: a.enabled, escalationMinutes: a.escalationMinutes } })}>Edit</button>
                <button className="danger" onClick={() => remove(a)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {total > PAGE_SIZE && (
        <div className="row between" aria-label="Pagination">
          <button className="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span className="muted">Page {page} of {pages}</span>
          <button className="secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </section>
  );
}
