import { useCallback, useEffect, useState } from 'react';
import { api, getToken, setToken, setUnauthorizedHandler } from './api';
import { AlarmsPage } from './pages/AlarmsPage';
import { AuthPage } from './pages/AuthPage';
import { BuddiesPage } from './pages/BuddiesPage';
import { MissionsAdminPage } from './pages/MissionsAdminPage';
import type { User } from './types';

type Tab = 'alarms' | 'buddies' | 'missions';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [booting, setBooting] = useState<boolean>(() => getToken() !== null);
  const [tab, setTab] = useState<Tab>('alarms');

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setTab('alarms');
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    if (!getToken()) return;
    api.me().then(setUser).catch(() => setToken(null)).finally(() => setBooting(false));
  }, [logout]);

  if (booting) return <p className="center muted">Loading…</p>;
  if (!user) return <AuthPage onAuthed={(u, token) => { setToken(token); setUser(u); }} />;

  return (
    <div className="app">
      <header className="topbar">
        <h1>WakeBuddy</h1>
        <nav aria-label="Main">
          <button className={tab === 'alarms' ? 'tab active' : 'tab'} onClick={() => setTab('alarms')}>Alarms</button>
          <button className={tab === 'buddies' ? 'tab active' : 'tab'} onClick={() => setTab('buddies')}>Buddies</button>
          {user.role === 'admin' && (
            <button className={tab === 'missions' ? 'tab active' : 'tab'} onClick={() => setTab('missions')}>Missions (admin)</button>
          )}
        </nav>
        <div className="who">
          <span>{user.displayName}{user.role === 'admin' ? ' · admin' : ''}</span>
          <button className="link" onClick={logout}>Log out</button>
        </div>
      </header>
      <main>
        {tab === 'alarms' && <AlarmsPage />}
        {tab === 'buddies' && <BuddiesPage />}
        {tab === 'missions' && user.role === 'admin' && <MissionsAdminPage />}
      </main>
    </div>
  );
}
