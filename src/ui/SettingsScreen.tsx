import { useState } from 'react';
import { signOut } from 'firebase/auth';
import { createInvite, updateHousehold } from '../data/api';
import { auth } from '../data/firebase';
import { parsePrice } from '../lib/items';
import { useHH } from './context';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** R1 budget and week, stores, R30 invite. */
export function SettingsScreen() {
  const { household, actor, fire, toast } = useHH();
  const [budget, setBudget] = useState(household.weeklyBudget ? household.weeklyBudget.toFixed(2) : '');
  const [newStore, setNewStore] = useState('');
  const [invite, setInvite] = useState<string | null>(null);
  const budgetValue = parsePrice(budget);

  const makeInvite = async () => {
    try {
      const code = await createInvite(actor, household.id);
      const url = `${location.origin}/?join=${code}`;
      setInvite(url);
      if (navigator.share) await navigator.share({ title: 'Join our Grocery Bot', text: 'Join our household on Grocery Bot', url }).catch(() => {});
    } catch (e) {
      toast(`Couldn't create invite: ${(e as Error).message}`);
    }
  };

  return (
    <section className="form">
      <h3>Weekly budget</h3>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          if (budgetValue == null) return;
          fire(updateHousehold(household.id, { weeklyBudget: budgetValue }));
          toast('Budget saved');
        }}
      >
        <label className="price-input grow">
          <span>$</span>
          <input inputMode="decimal" aria-label="Weekly budget" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="200.00" />
        </label>
        <button type="submit" className="primary" disabled={budgetValue == null}>Save</button>
      </form>
      <label>
        Week starts on
        <select value={household.weekStartDay} aria-label="Week starts on" onChange={(e) => fire(updateHousehold(household.id, { weekStartDay: Number(e.target.value) }))}>
          {DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
        </select>
      </label>

      <h3>Stores</h3>
      <div className="chips">
        {household.stores.map((s) => (
          <span key={s} className="chip">
            {s}
            <button className="icon-btn" aria-label={`Remove ${s}`} onClick={() => household.stores.length > 1 && fire(updateHousehold(household.id, { stores: household.stores.filter((x) => x !== s) }))}>✕</button>
          </span>
        ))}
      </div>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          const s = newStore.trim();
          if (!s || household.stores.includes(s)) return;
          fire(updateHousehold(household.id, { stores: [...household.stores, s] }));
          setNewStore('');
        }}
      >
        <input className="grow" aria-label="New store" value={newStore} onChange={(e) => setNewStore(e.target.value)} placeholder="Add a store" />
        <button type="submit">Add</button>
      </form>

      <h3>Household</h3>
      <p>{household.name}: {Object.values(household.memberNames ?? {}).join(', ')}</p>
      <button onClick={makeInvite}>Invite someone</button>
      {invite && (
        <p className="invite">
          Send this link: <input readOnly value={invite} aria-label="Invite link" onFocus={(e) => e.target.select()} />
        </p>
      )}

      <h3>Account</h3>
      <p className="muted">Signed in as {auth.currentUser?.email}</p>
      <button onClick={() => signOut(auth)}>Sign out</button>
    </section>
  );
}
