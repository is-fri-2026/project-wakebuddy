import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import type { Mission, MissionType } from '../types';

const TYPES: MissionType[] = ['math', 'qr', 'squat', 'pushup'];

export function MissionsAdminPage() {
  const [missions, setMissions] = useState<Mission[]>([]);
  const [type, setType] = useState<MissionType>('math');
  const [title, setTitle] = useState('');
  const [reps, setReps] = useState(10);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { setMissions(await api.listMissions()); } catch (e) { setError(e instanceof Error ? e.message : 'Could not load missions'); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function create(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api.createMission(type, title, type === 'squat' || type === 'pushup' ? { reps } : {});
      setTitle('');
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not create the mission'); }
  }

  async function toggle(m: Mission) {
    setError(null);
    try { await api.updateMission(m.id, { active: !m.active }); await load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not update the mission'); }
  }

  return (
    <section>
      <h2>Missions</h2>
      <p className="muted">Disabled missions stay on existing alarms but can't be picked for new ones.</p>
      <form className="card" onSubmit={create}>
        <h3>New mission</h3>
        <label>Type
          <select value={type} onChange={(e) => setType(e.target.value as MissionType)}>
            {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label>Title
          <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={80} />
        </label>
        {(type === 'squat' || type === 'pushup') && (
          <label>Reps
            <input type="number" min={1} max={100} value={reps} onChange={(e) => setReps(Number(e.target.value))} required />
          </label>
        )}
        <button type="submit">Create mission</button>
      </form>
      {error && <p role="alert" className="error">{error}</p>}
      <ul className="list">
        {missions.map((m) => (
          <li key={m.id} className={m.active ? 'card' : 'card off'}>
            <span>{m.title} <span className="muted">({m.type}{typeof m.config.reps === 'number' ? `, ${m.config.reps} reps` : ''})</span></span>
            <button className="secondary" onClick={() => toggle(m)}>{m.active ? 'Disable' : 'Enable'}</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
