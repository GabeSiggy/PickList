import { useEffect, useState } from 'react';
import { isConfigured } from '../data/firebase';
import { useAuthUser, useDoc } from '../data/hooks';
import type { Household } from '../lib/types';
import { HouseholdProvider, useHH } from './context';
import { ListScreen } from './ListScreen';
import { Onboarding } from './Onboarding';
import { ReceiptsScreen } from './ReceiptsScreen';
import { SettingsScreen } from './SettingsScreen';
import { ShopScreen } from './ShopScreen';
import { SignIn } from './SignIn';

type Tab = 'list' | 'shop' | 'receipts' | 'settings';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'list', label: 'List', icon: '📝' },
  { id: 'shop', label: 'Shop', icon: '🛒' },
  { id: 'receipts', label: 'Receipts', icon: '🧾' },
  { id: 'settings', label: 'Settings', icon: '⚙️' },
];

export function App() {
  const { user, loading } = useAuthUser();
  const profile = useDoc<{ householdId: string; name: string }>(user ? `users/${user.uid}` : null);
  const hid = profile.data?.householdId ?? null;
  const household = useDoc<Household>(hid ? `households/${hid}` : null);
  const [joinCode, setJoinCode] = useState(() => new URLSearchParams(location.search).get('join'));

  if (!isConfigured) return <main className="center"><h1>Grocery Bot</h1><p>Firebase settings are missing. See README.md, "Set up Firebase".</p></main>;
  if (loading) return <main className="center muted">Loading…</main>;
  if (!user) return <SignIn />;
  const actor = { uid: user.uid, name: user.displayName || user.email?.split('@')[0] || 'Me' };
  if (profile.loading || (hid && household.loading)) return <main className="center muted">Loading…</main>;
  if (!hid || !household.data || joinCode) return <Onboarding actor={actor} joinCode={joinCode} onDone={() => setJoinCode(null)} />;

  return (
    <HouseholdProvider actor={actor} household={household.data}>
      <Shell />
    </HouseholdProvider>
  );
}

function Shell() {
  const { toastMsg, household } = useHH();
  const [tab, setTab] = useState<Tab>(() => (sessionStorage.getItem('gb.tab') as Tab) || 'list');
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    sessionStorage.setItem('gb.tab', tab);
  }, [tab]);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    addEventListener('online', on);
    addEventListener('offline', off);
    return () => {
      removeEventListener('online', on);
      removeEventListener('offline', off);
    };
  }, []);

  return (
    <div className="app">
      <header>
        <h1>{TABS.find((t) => t.id === tab)!.label}</h1>
        <span className="muted">{household.name}</span>
      </header>
      {!online && <div className="offline">Offline. Changes are saved on this phone and will sync when you reconnect.</div>}
      <main>
        {tab === 'list' && <ListScreen />}
        {tab === 'shop' && <ShopScreen />}
        {tab === 'receipts' && <ReceiptsScreen />}
        {tab === 'settings' && <SettingsScreen />}
      </main>
      {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
      <nav className="tabs">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)} aria-current={tab === t.id}>
            <span aria-hidden>{t.icon}</span>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
