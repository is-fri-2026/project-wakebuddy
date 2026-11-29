import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import type { Mission, MissionType } from '../types';

const TYPES: MissionType[] = ['math', 'qr', 'squat', 'pushup'];
const needsReps = (type: MissionType) => type === 'squat' || type === 'pushup';

interface MissionForm { id: string | null; type: MissionType; title: string; reps: number; config: Record<string, unknown> }
const EMPTY: MissionForm = { id: null, type: 'math', title: '', reps: 10, config: {} };

export function MissionsAdminPage() {
  const [missions, setMissions] = useState<Mission[]>([]);
  const [form, setForm] = useState<MissionForm>(EMPTY);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { setMissions(await api.listMissions()); } catch (e) { setError(e instanceof Error ? e.message : 'Could not load missions'); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function run(action: () => Promise<unknown>): Promise<boolean> {
    setError(null);
    try {
      await action();
      await load();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
      return false;
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    const { id, type, title, reps } = form;
    // Keep other settings the mission already has, such as the number of math problems.
    const config = needsReps(type) ? { ...form.config, reps } : form.config;
    const saved = await run(() => (id ? api.updateMission(id, { title, config }) : api.createMission(type, title, config)));
    if (saved) setForm(EMPTY);
  }

  async function remove(m: Mission) {
    if (!window.confirm(`Delete the mission "${m.title}"?`)) return;
    const removed = await run(() => api.deleteMission(m.id));
    if (removed && form.id === m.id) setForm(EMPTY);
  }

  const edit = (m: Mission) =>
    setForm({ id: m.id, type: m.type, title: m.title, reps: typeof m.config.reps === 'number' ? m.config.reps : 10, config: m.config });

  return (
    <section>
      <h2>Missions</h2>
      <p className="muted">Disabled missions stay on existing alarms but can't be picked for new ones. A mission can only be deleted if no alarm uses it.</p>
      <form className="card" onSubmit={save}>
        <h3>{form.id ? 'Edit mission' : 'New mission'}</h3>
        <label>Type
          <select value={form.type} disabled={form.id !== null} onChange={(e) => setForm({ ...form, type: e.target.value as MissionType })}>
            {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label>Title
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required maxLength={80} />
        </label>
        {needsReps(form.type) && (
          <label>Reps
            <input type="number" min={1} max={100} value={form.reps} onChange={(e) => setForm({ ...form, reps: Number(e.target.value) })} required />
          </label>
        )}
        <div className="row">
          <button type="submit">{form.id ? 'Save changes' : 'Create mission'}</button>
          {form.id && <button type="button" className="secondary" onClick={() => setForm(EMPTY)}>Cancel</button>}
        </div>
      </form>
      {error && <p role="alert" className="error">{error}</p>}
      <ul className="list">
        {missions.map((m) => (
          <li key={m.id} className={m.active ? 'card' : 'card off'}>
            <span>{m.title} <span className="muted">({m.type}{typeof m.config.reps === 'number' ? `, ${m.config.reps} reps` : ''})</span></span>
            <div className="row">
              <button className="secondary" onClick={() => edit(m)}>Edit</button>
              <button className="secondary" onClick={() => run(() => api.updateMission(m.id, { active: !m.active }))}>{m.active ? 'Disable' : 'Enable'}</button>
              <button className="danger" onClick={() => remove(m)}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
