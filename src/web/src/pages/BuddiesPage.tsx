import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import type { BuddyLink } from '../types';

export function BuddiesPage() {
  const [links, setLinks] = useState<BuddyLink[]>([]);
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { setLinks(await api.listBuddies()); } catch (e) { setError(e instanceof Error ? e.message : 'Could not load buddies'); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function run(action: () => Promise<unknown>, done?: string) {
    setError(null);
    setNotice(null);
    try { await action(); if (done) setNotice(done); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong'); }
  }

  function invite(e: FormEvent) {
    e.preventDefault();
    void run(() => api.invite(email), 'Invite sent.').then(() => setEmail(''));
  }

  const incoming = links.filter((l) => l.direction === 'incoming' && l.status === 'pending');
  const others = links.filter((l) => !(l.direction === 'incoming' && l.status === 'pending'));

  return (
    <section>
      <h2>Buddies</h2>
      <p className="muted">Your buddy is notified if you don't dismiss an alarm in time. They need a WakeBuddy account.</p>
      <form className="card row" onSubmit={invite}>
        <label className="grow">Invite by email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <button type="submit">Invite</button>
      </form>
      {error && <p role="alert" className="error">{error}</p>}
      {notice && <p role="status" className="ok">{notice}</p>}

      {incoming.length > 0 && (
        <>
          <h3>Invites for you</h3>
          <ul className="list">
            {incoming.map((l) => (
              <li key={l.id} className="card">
                <span>{l.person.displayName} <span className="muted">({l.person.email})</span> wants you as their buddy</span>
                <div className="row">
                  <button onClick={() => run(() => api.accept(l.id))}>Accept</button>
                  <button className="secondary" onClick={() => run(() => api.removeBuddy(l.id))}>Decline</button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <h3>Your buddies</h3>
      {others.length === 0 ? <p className="muted">No buddies yet.</p> : (
        <ul className="list">
          {others.map((l) => (
            <li key={l.id} className="card">
              <span>
                {l.person.displayName} <span className="muted">({l.person.email})</span>{' '}
                <span className={l.status === 'accepted' ? 'badge ok' : 'badge'}>{l.status === 'accepted' ? 'buddy' : l.direction === 'outgoing' ? 'invite pending' : l.status}</span>
              </span>
              <button className="danger" onClick={() => window.confirm('Remove this buddy?') && run(() => api.removeBuddy(l.id))}>Remove</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
